const API = "/api";

async function enviarFormulario(url, method, payload, form, idField, recargar) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();

  if (!res.ok) {
    alert(data.error || "No se pudo guardar el registro.");
    return false;
  }

  form.reset();
  if (idField) document.getElementById(idField).value = "";
  recargar();
  return true;
}

async function verificarSalud() {
  const badge = document.getElementById("status-badge");
  try {
    const res = await fetch(`${API}/health`);
    const data = await res.json();
    badge.textContent = data.ok ? `Activo · ${data.db}` : "Sin conexion";
  } catch {
    badge.textContent = "Error API";
    badge.style.background = "#dc2626";
  }
}

// --- CLIENTES ---
async function cargarClientes() {
  const res = await fetch(`${API}/clientes`);
  const data = await res.json();
  const tbody = document.getElementById("tabla-clientes");
  tbody.innerHTML = data.map(c => `
    <tr>
      <td>${c.nombre_completo || ""}</td>
      <td>${c.dui || ""}</td>
      <td>${c.telefono || ""}</td>
      <td>${c.correo || ""}</td>
      <td>
        <button class="edit" onclick='editarCliente(${JSON.stringify(c)})'>Editar</button>
        <button class="danger" onclick="eliminarCliente('${c._id}')">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

function editarCliente(c) {
  document.getElementById("cliente-id").value = c._id;
  document.getElementById("cliente-nombre").value = c.nombre_completo || "";
  document.getElementById("cliente-dui").value = c.dui || "";
  document.getElementById("cliente-telefono").value = c.telefono || "";
  document.getElementById("cliente-correo").value = c.correo || "";
}

async function eliminarCliente(id) {
  await fetch(`${API}/clientes/${id}`, { method: "DELETE" });
  cargarClientes();
}

document.getElementById("form-cliente").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!e.target.reportValidity()) return;
  const id = document.getElementById("cliente-id").value;
  const payload = {
    nombre_completo: document.getElementById("cliente-nombre").value.trim(),
    dui: document.getElementById("cliente-dui").value.trim(),
    telefono: document.getElementById("cliente-telefono").value.trim(),
    correo: document.getElementById("cliente-correo").value.trim(),
  };
  await enviarFormulario(
    id ? `${API}/clientes/${id}` : `${API}/clientes`,
    id ? "PUT" : "POST",
    payload,
    e.target,
    "cliente-id",
    cargarClientes
  );
});

document.getElementById("btn-cancelar-cliente").addEventListener("click", () => {
  document.getElementById("form-cliente").reset();
  document.getElementById("cliente-id").value = "";
});

// --- REPARTIDORES ---
async function cargarRepartidores() {
  const res = await fetch(`${API}/repartidores`);
  const data = await res.json();
  const tbody = document.getElementById("tabla-repartidores");
  tbody.innerHTML = data.map(r => {
    const zonas = Array.isArray(r.zonas_asignadas) ? r.zonas_asignadas.join(", ") : (r.zonas || "");
    const disp = r.disponibilidad === false || r.disponible === false ? "No" : "Si";
    const entregas = r.envios_entregados ?? r.entregas ?? 0;
    return `
      <tr>
        <td>${r.nombre_completo || r.nombre || ""}</td>
        <td>${disp}</td>
        <td>${zonas}</td>
        <td>${entregas}</td>
        <td>
          <button class="edit" onclick='editarRepartidor(${JSON.stringify(r)})'>Editar</button>
          <button class="danger" onclick="eliminarRepartidor('${r._id}')">Eliminar</button>
        </td>
      </tr>
    `;
  }).join("");
}

function editarRepartidor(r) {
  document.getElementById("repartidor-id").value = r._id;
  document.getElementById("repartidor-nombre").value = r.nombre_completo || r.nombre || "";
  const dispVal = r.disponibilidad === false || r.disponible === false ? "false" : "true";
  document.getElementById("repartidor-disponible").value = dispVal;
  const zonas = Array.isArray(r.zonas_asignadas) ? r.zonas_asignadas.join(", ") : (r.zonas || "");
  document.getElementById("repartidor-zonas").value = zonas;
  document.getElementById("repartidor-entregas").value = r.envios_entregados ?? r.entregas ?? 0;
}

async function eliminarRepartidor(id) {
  await fetch(`${API}/repartidores/${id}`, { method: "DELETE" });
  cargarRepartidores();
}

document.getElementById("form-repartidor").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!e.target.reportValidity()) return;
  const id = document.getElementById("repartidor-id").value;
  const zonasRaw = document.getElementById("repartidor-zonas").value;
  const zonasArr = zonasRaw ? zonasRaw.split(",").map(s => s.trim()).filter(Boolean) : [];
  const payload = {
    nombre_completo: document.getElementById("repartidor-nombre").value.trim(),
    disponibilidad: document.getElementById("repartidor-disponible").value === "true",
    zonas_asignadas: zonasArr,
    envios_entregados: Number(document.getElementById("repartidor-entregas").value || 0),
  };
  await enviarFormulario(
    id ? `${API}/repartidores/${id}` : `${API}/repartidores`,
    id ? "PUT" : "POST",
    payload,
    e.target,
    "repartidor-id",
    cargarRepartidores
  );
});

document.getElementById("btn-cancelar-repartidor").addEventListener("click", () => {
  document.getElementById("form-repartidor").reset();
  document.getElementById("repartidor-id").value = "";
});

// --- ENVIOS ---
async function cargarEnvios() {
  const res = await fetch(`${API}/envios`);
  const data = await res.json();
  const tbody = document.getElementById("tabla-envios");
  tbody.innerHTML = data.map(ev => `
    <tr>
      <td>${ev.estado || ""}</td>
      <td>${ev.departamento || ev.destino_departamento || ""}</td>
      <td>$${Number(ev.costo_envio ?? ev.costo ?? 0).toFixed(2)}</td>
      <td>${ev.cliente_id || ev.cliente || ""}</td>
      <td>
        <button class="edit" onclick='editarEnvio(${JSON.stringify(ev)})'>Editar</button>
        <button class="danger" onclick="eliminarEnvio('${ev._id}')">Eliminar</button>
      </td>
    </tr>
  `).join("");
}

function editarEnvio(ev) {
  document.getElementById("envio-id").value = ev._id;
  document.getElementById("envio-estado").value = ev.estado || "pendiente";
  document.getElementById("envio-departamento").value = ev.departamento || ev.destino_departamento || "";
  document.getElementById("envio-costo").value = ev.costo_envio ?? ev.costo ?? "";
  document.getElementById("envio-cliente").value = ev.cliente_id || ev.cliente || "";
}

async function eliminarEnvio(id) {
  await fetch(`${API}/envios/${id}`, { method: "DELETE" });
  cargarEnvios();
}

document.getElementById("form-envio").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!e.target.reportValidity()) return;
  const id = document.getElementById("envio-id").value;
  const payload = {
    estado: document.getElementById("envio-estado").value,
    departamento: document.getElementById("envio-departamento").value.trim(),
    costo_envio: Number(document.getElementById("envio-costo").value || 0),
    cliente_id: document.getElementById("envio-cliente").value.trim() || undefined,
  };
  await enviarFormulario(
    id ? `${API}/envios/${id}` : `${API}/envios`,
    id ? "PUT" : "POST",
    payload,
    e.target,
    "envio-id",
    cargarEnvios
  );
});

document.getElementById("btn-cancelar-envio").addEventListener("click", () => {
  document.getElementById("form-envio").reset();
  document.getElementById("envio-id").value = "";
});

// --- 5 BUSQUEDAS FILTRADAS ---
function mostrarResultado(titulo, data) {
  const out = document.getElementById("resultado-busqueda");
  document.getElementById("query-result-title").textContent = titulo;
  const registros = Array.isArray(data.data) ? data.data : [];
  const total = data.total ?? registros.length;

  if (registros.length === 0) {
    out.textContent = `${titulo}\n\nNo se encontraron resultados.`;
    return;
  }

  const filas = registros.map((registro, index) => {
    const datos = Object.entries(registro)
      .filter(([clave]) => clave !== "_id")
      .map(([clave, valor]) => {
        const texto = Array.isArray(valor) ? valor.join(", ") : String(valor ?? "");
        return `${clave.replaceAll("_", " ")}: ${texto}`;
      })
      .join("\n");
    return `${index + 1}. ${datos}`;
  });

  out.textContent = `${titulo}\nResultados encontrados: ${total}\n\n${filas.join("\n\n")}`;
}

async function buscarEnvios() {
  const params = new URLSearchParams();
  const estado = document.getElementById("f-envio-estado").value.trim();
  const depto = document.getElementById("f-envio-depto").value.trim();
  const maxCosto = document.getElementById("f-envio-maxcosto").value;
  if (estado) params.set("estado", estado);
  if (depto) params.set("departamento", depto);
  if (maxCosto) params.set("maxCosto", maxCosto);
  const res = await fetch(`${API}/busquedas/envios?${params.toString()}`);
  mostrarResultado("Envios Filtrados", await res.json());
}

async function buscarRepartidoresDisp() {
  const params = new URLSearchParams();
  const disp = document.getElementById("f-rep-disp").value;
  const zona = document.getElementById("f-rep-zona").value.trim();
  if (disp) params.set("disponible", disp);
  if (zona) params.set("zona", zona);
  const res = await fetch(`${API}/busquedas/repartidores-disponibles?${params.toString()}`);
  mostrarResultado("Repartidores Disponibles", await res.json());
}

async function buscarPagosRevision() {
  const params = new URLSearchParams();
  const estado = document.getElementById("f-pago-estado").value.trim();
  const minMonto = document.getElementById("f-pago-minmonto").value;
  const metodo = document.getElementById("f-pago-metodo").value.trim();
  if (estado) params.set("estado", estado);
  if (minMonto) params.set("minMonto", minMonto);
  if (metodo) params.set("metodo", metodo);
  const res = await fetch(`${API}/busquedas/pagos-revision?${params.toString()}`);
  mostrarResultado("Pagos en Revision", await res.json());
}

async function buscarClientesTop() {
  const limite = document.getElementById("f-clientes-limite").value || 5;
  const res = await fetch(`${API}/busquedas/clientes-top?limite=${limite}`);
  mostrarResultado("Clientes Top", await res.json());
}

async function buscarRepartidoresTop() {
  const minEntregas = document.getElementById("f-rep-entregas").value || 1;
  const res = await fetch(`${API}/busquedas/repartidores-top?minEntregas=${minEntregas}`);
  mostrarResultado("Repartidores Alto Volumen", await res.json());
}

verificarSalud();
cargarClientes();
cargarRepartidores();
cargarEnvios();

const screenTitles = {
  clientes: "Clientes",
  repartidores: "Repartidores",
  envios: "Envios",
  busquedas: "Consultas",
};

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    const screenName = button.dataset.screen;

    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".screen").forEach((screen) => screen.classList.remove("active"));

    button.classList.add("active");
    document.getElementById(`screen-${screenName}`).classList.add("active");
    document.getElementById("page-title").textContent = screenTitles[screenName];
  });
});

document.querySelectorAll(".query-tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".query-tab").forEach((tab) => tab.classList.remove("active"));
    document.querySelectorAll(".query-card").forEach((card) => card.classList.remove("active"));

    button.classList.add("active");
    const card = document.querySelector(`[data-query-card="${button.dataset.query}"]`);
    if (card) card.classList.add("active");
  });
});
