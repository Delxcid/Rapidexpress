const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || "rapidexpress";

if (!uri) {
  throw new Error("Falta MONGODB_URI en el archivo .env");
}

const client = new MongoClient(uri);
let db;

async function connectDB() {
  if (db) return db;
  await client.connect();
  db = client.db(dbName);
  console.log(`Conectado a MongoDB Atlas -> DB: ${dbName}`);
  return db;
}

function getDB() {
  if (!db) {
    throw new Error("La base de datos aún no se ha inicializado");
  }
  return db;
}

module.exports = { connectDB, getDB };