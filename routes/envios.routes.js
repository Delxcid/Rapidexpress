const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const router = express.Router();
const collectionName = "envios";

function isValidId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const envios = await db.collection(collectionName).find({}).toArray();
    res.json(envios);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de envio invalido" });
    }
    const db = getDB();
    const envio = await db.collection(collectionName).findOne({ _id: new ObjectId(id) });
    if (!envio) {
      return res.status(404).json({ error: "Envio no encontrado" });
    }
    res.json(envio);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = req.body;
    const estado = body.estado || "pendiente";
    const departamento = typeof (body.departamento || body.destino_departamento) === "string"
      ? (body.departamento || body.destino_departamento).trim()
      : "";
    const costoValue = body.costo_envio !== undefined ? body.costo_envio : body.costo;
    const costo = costoValue !== undefined && costoValue !== "" ? Number(costoValue) : NaN;

    if (!departamento) {
      return res.status(400).json({ error: "El departamento es obligatorio" });
    }
    if (!Number.isFinite(costo) || costo < 0) {
      return res.status(400).json({ error: "El costo de envio debe ser mayor o igual a cero" });
    }

    const nuevoEnvio = {
      ...body,
      estado,
      departamento,
      costo_envio: costo,
      fecha_creacion: body.fecha_creacion || new Date(),
    };

    const db = getDB();
    const resultado = await db.collection(collectionName).insertOne(nuevoEnvio);
    res.status(201).json({
      message: "Envio creado",
      id: resultado.insertedId,
      data: { _id: resultado.insertedId, ...nuevoEnvio },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de envio invalido" });
    }
    const departamento = req.body.departamento ?? req.body.destino_departamento ?? "";
    const costo = req.body.costo_envio !== undefined
      ? Number(req.body.costo_envio)
      : req.body.costo !== undefined
      ? Number(req.body.costo)
      : null;
    if (!String(departamento).trim()) {
      return res.status(400).json({ error: "El departamento es obligatorio" });
    }
    if (costo !== null && (!Number.isFinite(costo) || costo < 0)) {
      return res.status(400).json({ error: "El costo de envio debe ser mayor o igual a cero" });
    }
    const actualizacion = { ...req.body };
    delete actualizacion._id;
    if (actualizacion.departamento !== undefined) {
      actualizacion.departamento = String(actualizacion.departamento).trim();
    }
    if (actualizacion.costo_envio !== undefined) {
      actualizacion.costo_envio = Number(actualizacion.costo_envio);
    }

    const db = getDB();
    const resultado = await db.collection(collectionName).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: actualizacion },
      { returnDocument: "after" }
    );
    if (!resultado) {
      return res.status(404).json({ error: "Envio no encontrado" });
    }
    res.json({ message: "Envio actualizado", data: resultado });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ error: "ID de envio invalido" });
    }
    const db = getDB();
    const resultado = await db.collection(collectionName).deleteOne({ _id: new ObjectId(id) });
    if (resultado.deletedCount === 0) {
      return res.status(404).json({ error: "Envio no encontrado" });
    }
    res.json({ message: "Envio eliminado" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
