const user = JSON.parse(localStorage.getItem("user"));
if (!user) location.href = "/";

document.getElementById("userPhone").textContent = user.phone;

// cargar productos
async function cargarProductos() {
  const res = await fetch("/api/productos");
  const productos = await res.json();
  const cont = document.getElementById("productos");
  cont.innerHTML = "";
  productos.forEach(p => {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = `
      <h3>${p.nombre}</h3>
      <p>Monto: COP ${p.monto.toLocaleString()}</p>
      <p>Ingreso diario: COP ${p.diario.toLocaleString()}</p>
      <button onclick="comprar(${p.id})">Comprar</button>
    `;
    cont.appendChild(div);
  });
}
cargarProductos();

// comprar
async function paymentSent() {
  const u = JSON.parse(localStorage.getItem("currentUser"));
  if (!u) return alert("Error: sesión no encontrada");

  // Datos del producto actual mostrado en el pago
  const producto = document.getElementById("payTitle").innerText;
  const monto = parseInt(document.getElementById("payAmount").innerText.replace(/\D/g, ""));
  const diario = parseInt(document.getElementById("payDaily").innerText.replace(/\D/g, ""));
  const total = parseInt(document.getElementById("payTotal").innerText.replace(/\D/g, ""));

  try {
    const res = await fetch("/api/comprar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: u.phone, producto, monto, diario, total })
    });

    const data = await res.json();
    if (res.ok) {
      alert("✅ Solicitud enviada al administrador para aprobación");
      goHome();
    } else {
      alert(data.error || "Error al registrar inversión");
    }
  } catch (err) {
    console.error(err);
    alert("⚠️ Error de conexión con el servidor");
  }
}


// retiro
document.getElementById("withdrawBtn").onclick = async () => {
  const nequi = document.getElementById("nequiPhone").value.trim();
  const amount = parseInt(document.getElementById("withdrawAmount").value);
  if (!nequi || !amount) return alert("Completa los campos");

  const res = await fetch("/api/withdraw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: user.phone, amount })
  });
  const data = await res.json();
  alert(data.error ? data.error : "Solicitud enviada correctamente");
};

// navegación
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    document.getElementById(btn.dataset.view).classList.add("active");
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  };
});

// logout
document.getElementById("logoutBtn").onclick = () => {
  localStorage.removeItem("user");
  location.href = "/";
};
