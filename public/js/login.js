document.getElementById("loginBtn").addEventListener("click", async () => {
  const name = document.getElementById("name").value;
  const phone = document.getElementById("phone").value;
  const password = document.getElementById("password").value;
  const msg = document.getElementById("msg");

  if (!phone || !password) return msg.textContent = "Ingresa tus datos.";

  try {
    let res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, password })
    });
    let data = await res.json();

    if (res.ok) {
      localStorage.setItem("user", JSON.stringify(data));
      location.href = "/home";
    } else if (data.error === "Usuario no encontrado") {
      // crear cuenta
      res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, password })
      });
      data = await res.json();
      if (res.ok) {
        localStorage.setItem("user", JSON.stringify(data));
        location.href = "/home";
      } else msg.textContent = data.error;
    } else msg.textContent = data.error;
  } catch (err) {
    msg.textContent = "Error de conexión con el servidor.";
  }
});
