const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const router = express.Router();
const collectionName = "clientes";

function isValidId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

// GET /api/clientes - Listar todos los clientes
router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const clientes = await db.collection(collectionName).find({}).toArray();
    res.json(clientes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/clientes/:id - Obtener un cliente por ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de cliente inválido" });
    }
    const db = getDB();
    const cliente = await db
      .collection(collectionName)
      .findOne({ _id: new ObjectId(id) });

    if (!cliente) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.json(cliente);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/clientes - Crear un cliente
router.post("/", async (req, res) => {
  try {
    const { nombre_completo, dui, telefono, correo, direccion, auditoria } = req.body;
    const nombre = typeof nombre_completo === "string" ? nombre_completo.trim() : "";
    const duiLimpio = typeof dui === "string" ? dui.trim() : "";
    if (!nombre || !duiLimpio) {
      return res
        .status(400)
        .json({ error: "Nombre completo y DUI son obligatorios" });
    }

    const nuevoCliente = {
      nombre_completo: nombre,
      dui: duiLimpio,
      telefono: telefono || "",
      correo: correo || "",
      direccion: direccion || {},
      auditoria: Array.isArray(auditoria)
        ? auditoria
        : [{ accion: "creado", fecha: new Date() }],
    };

    const db = getDB();
    const resultado = await db.collection(collectionName).insertOne(nuevoCliente);
    res.status(201).json({
      message: "Cliente creado",
      id: resultado.insertedId,
      data: { _id: resultado.insertedId, ...nuevoCliente },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/clientes/:id - Actualizar un cliente
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de cliente inválido" });
    }

    const nombre = typeof req.body.nombre_completo === "string" ? req.body.nombre_completo.trim() : "";
    const dui = typeof req.body.dui === "string" ? req.body.dui.trim() : "";
    if (!nombre || !dui) {
      return res.status(400).json({ error: "Nombre completo y DUI son obligatorios" });
    }

    const camposActualizables = { ...req.body };
    delete camposActualizables._id;
    camposActualizables.nombre_completo = nombre;
    camposActualizables.dui = dui;

    const db = getDB();
    const resultado = await db.collection(collectionName).findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: camposActualizables,
        $push: { auditoria: { accion: "actualizado", fecha: new Date() } },
      },
      { returnDocument: "after" }
    );

    if (!resultado) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.json({ message: "Cliente actualizado", data: resultado });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/clientes/:id - Eliminar un cliente
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de cliente inválido" });
    }

    const db = getDB();
    const resultado = await db
      .collection(collectionName)
      .deleteOne({ _id: new ObjectId(id) });

    if (resultado.deletedCount === 0) {
      return res.status(404).json({ error: "Cliente no encontrado" });
    }
    res.json({ message: "Cliente eliminado" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;