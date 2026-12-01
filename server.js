const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { connectDB } = require("./config/db");
const clientesRoutes = require("./routes/clientes.routes");
const repartidoresRoutes = require("./routes/repartidores.routes");
const enviosRoutes = require("./routes/envios.routes");
const busquedasRoutes = require("./routes/busquedas.routes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/clientes", clientesRoutes);
app.use("/api/repartidores", repartidoresRoutes);
app.use("/api/envios", enviosRoutes);
app.use("/api/busquedas", busquedasRoutes);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: process.env.DB_NAME || "rapidexpress" });
});

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error al conectar a MongoDB:", err.message);
    process.exit(1);
  });
