const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const router = express.Router();
const collectionName = "repartidores";

function isValidId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

// GET /api/repartidores - Listar todos los repartidores
router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const repartidores = await db.collection(collectionName).find({}).toArray();
    res.json(repartidores);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/repartidores/:id - Obtener un repartidor por ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de repartidor inválido" });
    }

    const db = getDB();
    const repartidor = await db
      .collection(collectionName)
      .findOne({ _id: new ObjectId(id) });

    if (!repartidor) {
      return res.status(404).json({ error: "Repartidor no encontrado" });
    }
    res.json(repartidor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/repartidores - Crear un repartidor
router.post("/", async (req, res) => {
  try {
    const body = req.body;
    const nombre = typeof (body.nombre_completo || body.nombre) === "string"
      ? (body.nombre_completo || body.nombre).trim()
      : "";

    if (!nombre) {
      return res
        .status(400)
        .json({ error: "nombre o nombre_completo es obligatorio" });
    }

    const nuevoRepartidor = {
      ...body,
      nombre_completo: body.nombre_completo || nombre,
      disponibilidad:
        body.disponibilidad !== undefined ? body.disponibilidad : true,
      zonas_asignadas: Array.isArray(body.zonas_asignadas)
        ? body.zonas_asignadas
        : Array.isArray(body.zonas)
        ? body.zonas
        : [],
      envios_entregados:
        body.envios_entregados !== undefined ? Number(body.envios_entregados) : 0,
    };

    const db = getDB();
    const resultado = await db
      .collection(collectionName)
      .insertOne(nuevoRepartidor);

    res.status(201).json({
      message: "Repartidor creado",
      id: resultado.insertedId,
      data: { _id: resultado.insertedId, ...nuevoRepartidor },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/repartidores/:id - Actualizar un repartidor
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de repartidor inválido" });
    }

    const nombre = typeof (req.body.nombre_completo || req.body.nombre) === "string"
      ? (req.body.nombre_completo || req.body.nombre).trim()
      : "";
    if (!nombre) {
      return res.status(400).json({ error: "El nombre completo es obligatorio" });
    }

    const camposActualizables = { ...req.body };
    delete camposActualizables._id;
    if (camposActualizables.nombre_completo !== undefined) {
      camposActualizables.nombre_completo = camposActualizables.nombre_completo.trim();
    }

    const db = getDB();
    const resultado = await db.collection(collectionName).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: camposActualizables },
      { returnDocument: "after" }
    );

    if (!resultado) {
      return res.status(404).json({ error: "Repartidor no encontrado" });
    }
    res.json({ message: "Repartidor actualizado", data: resultado });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/repartidores/:id - Eliminar un repartidor
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de repartidor inválido" });
    }

    const db = getDB();
    const resultado = await db
      .collection(collectionName)
      .deleteOne({ _id: new ObjectId(id) });

    if (resultado.deletedCount === 0) {
      return res.status(404).json({ error: "Repartidor no encontrado" });
    }
    res.json({ message: "Repartidor eliminado" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;