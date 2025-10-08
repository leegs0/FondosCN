document.getElementById("adminLoginBtn").onclick = async () => {
  const user = document.getElementById("adminUser").value;
  const password = document.getElementById("adminPass").value;
  const msg = document.getElementById("adminMsg");

  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user, password })
  });

  const data = await res.json();
  if (res.ok) {
    document.getElementById("loginAdmin").style.display = "none";
    document.getElementById("adminPanel").style.display = "block";
    cargarUsuarios();
    cargarOrdenes();
    cargarRetiros();
  } else msg.textContent = data.error;
};

async function cargarUsuarios() {
  const res = await fetch("/api/admin/usuarios");
  const users = await res.json();
  const table = document.getElementById("usuariosTable");
  table.innerHTML = `
    <tr><th>Nombre</th><th>Teléfono</th><th>Saldo</th><th>Ingresos</th></tr>
  `;
  users.forEach(u => {
    table.innerHTML += `<tr><td>${u.name || "Sin nombre"}</td><td>${u.phone}</td><td>${u.saldo}</td><td>${u.ingresos}</td></tr>`;
  });
}

async function cargarOrdenes() {
  const res = await fetch("/api/admin/ordenes");
  const ordenes = await res.json();
  const cont = document.getElementById("ordenes");
  cont.innerHTML = "";
  ordenes.forEach(o => {
    cont.innerHTML += `
      <div class="card">
        <p><b>${o.producto}</b></p>
        <p>Usuario: ${o.phone}</p>
        <p>Monto: ${o.monto}</p>
        <button onclick="accionOrden(${o.id}, 'aprobar')">Aprobar</button>
        <button onclick="accionOrden(${o.id}, 'rechazar')">Rechazar</button>
      </div>`;
  });
}

async function accionOrden(id, accion) {
  await fetch(`/api/admin/ordenes/${id}/accion`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accion })
  });
  cargarOrdenes();
}

async function cargarRetiros() {
  const res = await fetch("/api/admin/retiros");
  const retiros = await res.json();
  const cont = document.getElementById("retiros");
  cont.innerHTML = "";
  retiros.forEach(r => {
    cont.innerHTML += `
      <div class="card">
        <p>Usuario: ${r.phone}</p>
        <p>Monto: ${r.monto}</p>
        <button onclick="accionRetiro(${r.id}, 'aprobar')">Aprobar</button>
        <button onclick="accionRetiro(${r.id}, 'rechazar')">Rechazar</button>
      </div>`;
  });
}

async function accionRetiro(id, accion) {
  await fetch(`/api/admin/retiros/${id}/accion`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accion })
  });
  cargarRetiros();
}
