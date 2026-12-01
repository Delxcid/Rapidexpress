const express = require("express");
const { getDB } = require("../config/db");

const router = express.Router();

// 1. Envios pendientes o en ruta, por departamento y costo de envio
// GET /api/busquedas/envios?estado=pendiente|en ruta&departamento=San Miguel&maxCosto=10&minCosto=2
router.get("/envios", async (req, res) => {
  try {
    const db = getDB();
    const { estado, departamento, minCosto, maxCosto } = req.query;
    const filtros = [];

    if (estado) {
      filtros.push({ estado: { $regex: `^${estado}$`, $options: "i" } });
    } else {
      filtros.push({
        estado: { $in: ["pendiente", "pendientes", "en ruta", "en_ruta"] },
      });
    }

    if (departamento) {
      filtros.push({
        $or: [
          { departamento: { $regex: departamento, $options: "i" } },
          { destino_departamento: { $regex: departamento, $options: "i" } },
        ],
      });
    }

    const costoCond = {};
    if (minCosto !== undefined && minCosto !== "") costoCond.$gte = Number(minCosto);
    if (maxCosto !== undefined && maxCosto !== "") costoCond.$lte = Number(maxCosto);

    if (Object.keys(costoCond).length > 0) {
      filtros.push({
        $or: [{ costo_envio: costoCond }, { costo: costoCond }],
      });
    }

    const query = filtros.length > 0 ? { $and: filtros } : {};
    const resultados = await db.collection("envios").find(query).toArray();
    res.json({ total: resultados.length, data: resultados });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Repartidores disponibles por zonas asignadas (disponibilidad y zonas)
// GET /api/busquedas/repartidores-disponibles?disponible=true&zona=Centro
router.get("/repartidores-disponibles", async (req, res) => {
  try {
    const db = getDB();
    const { disponible, zona } = req.query;
    const filtros = [];

    if (disponible !== undefined && disponible !== "") {
      const esBool = disponible === "true" || disponible === "false";
      if (esBool) {
        const val = disponible === "true";
        filtros.push({
          $or: [
            { disponibilidad: val },
            { disponible: val },
            { estado: val ? { $regex: "^disponible$", $options: "i" } : { $ne: null } },
          ],
        });
      } else {
        filtros.push({
          $or: [
            { disponibilidad: { $regex: disponible, $options: "i" } },
            { estado: { $regex: disponible, $options: "i" } },
          ],
        });
      }
    }

    if (zona) {
      filtros.push({
        $or: [
          { zonas_asignadas: { $regex: zona, $options: "i" } },
          { zonas: { $regex: zona, $options: "i" } },
          { zona: { $regex: zona, $options: "i" } },
        ],
      });
    }

    const query = filtros.length > 0 ? { $and: filtros } : {};
    const resultados = await db.collection("repartidores").find(query).toArray();
    res.json({ total: resultados.length, data: resultados });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Pagos que requieren revision segun estado, monto y metodo de pago
// GET /api/busquedas/pagos-revision?estado=revision&minMonto=10&maxMonto=100&metodo=transferencia
router.get("/pagos-revision", async (req, res) => {
  try {
    const db = getDB();
    const { estado, minMonto, maxMonto, metodo } = req.query;
    const filtros = [];

    if (estado) {
      filtros.push({ estado: { $regex: estado, $options: "i" } });
    } else {
      filtros.push({
        $or: [
          { requiere_revision: true },
          { estado: { $regex: "revision|revisión|pendiente", $options: "i" } },
        ],
      });
    }

    const montoCond = {};
    if (minMonto !== undefined && minMonto !== "") montoCond.$gte = Number(minMonto);
    if (maxMonto !== undefined && maxMonto !== "") montoCond.$lte = Number(maxMonto);
    if (Object.keys(montoCond).length > 0) {
      filtros.push({ monto: montoCond });
    }

    if (metodo) {
      filtros.push({
        $or: [
          { metodo_pago: { $regex: metodo, $options: "i" } },
          { metodo: { $regex: metodo, $options: "i" } },
        ],
      });
    }

    const query = filtros.length > 0 ? { $and: filtros } : {};
    const resultados = await db.collection("pagos").find(query).toArray();
    res.json({ total: resultados.length, data: resultados });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Clientes con mayor cantidad de envios y costos acumulados
// GET /api/busquedas/clientes-top?limite=5
router.get("/clientes-top", async (req, res) => {
  try {
    const db = getDB();
    const limite = Number(req.query.limite) || 10;

    const pipeline = [
      {
        $addFields: {
          costoNum: {
            $toDouble: {
              $ifNull: ["$costo_envio", { $ifNull: ["$costo", 0] }],
            },
          },
          clienteIdStr: {
            $toString: {
              $ifNull: ["$cliente_id", { $ifNull: ["$clienteId", "$cliente"] }],
            },
          },
        },
      },
      {
        $group: {
          _id: "$clienteIdStr",
          cantidad_envios: { $sum: 1 },
          costo_acumulado: { $sum: "$costoNum" },
        },
      },
      { $sort: { cantidad_envios: -1, costo_acumulado: -1 } },
      { $limit: limite },
      {
        $lookup: {
          from: "clientes",
          let: { cid: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: [{ $toString: "$_id" }, "$$cid"] },
              },
            },
          ],
          as: "cliente_info",
        },
      },
      {
        $unwind: {
          path: "$cliente_info",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          cliente_id: "$_id",
          nombre_completo: { $ifNull: ["$cliente_info.nombre_completo", "Cliente sin nombre"] },
          correo: "$cliente_info.correo",
          cantidad_envios: 1,
          costo_acumulado: { $round: ["$costo_acumulado", 2] },
        },
      },
    ];

    const resultados = await db.collection("envios").aggregate(pipeline).toArray();
    res.json({ total: resultados.length, data: resultados });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Repartidores con alto volumen de entregas con filtro de cantidad de envios entregados
// GET /api/busquedas/repartidores-top?minEntregas=3
router.get("/repartidores-top", async (req, res) => {
  try {
    const db = getDB();
    const minEntregas = req.query.minEntregas !== undefined && req.query.minEntregas !== ""
      ? Number(req.query.minEntregas)
      : 1;

    const pipeline = [
      {
        $addFields: {
          entregasNum: {
            $toInt: {
              $ifNull: [
                "$envios_entregados",
                { $ifNull: ["$entregas_completadas", { $ifNull: ["$entregas", 0] }] },
              ],
            },
          },
        },
      },
      { $match: { entregasNum: { $gte: minEntregas } } },
      { $sort: { entregasNum: -1 } },
      {
        $project: {
          nombre_completo: { $ifNull: ["$nombre_completo", "$nombre"] },
          disponibilidad: 1,
          zonas_asignadas: { $ifNull: ["$zonas_asignadas", "$zonas"] },
          envios_entregados: "$entregasNum",
        },
      },
    ];

    const resultados = await db.collection("repartidores").aggregate(pipeline).toArray();
    res.json({ total: resultados.length, minEntregas, data: resultados });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
