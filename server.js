const express = require("express");
const path = require("path");
const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "home.html")); 
});

// ✅ Conexión a la base de datos
const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("data.db", (err) => {
  if (err) {
    console.error("Error al conectar con la base de datos:", err.message);
  } else {
    console.log("📁 Base de datos conectada correctamente.");
  }
});

// ✅ Crear tablas si no existen
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    phone TEXT UNIQUE,
    password TEXT,
    saldo REAL DEFAULT 0,
    ingresos REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS productos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT,
    monto REAL,
    diario REAL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS ordenes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT,
    producto TEXT,
    monto REAL,
    estado TEXT DEFAULT 'pendiente'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS retiros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT,
    monto REAL,
    estado TEXT DEFAULT 'pendiente'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS inversiones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT,
    producto TEXT,
    monto REAL,
    diario REAL,
    progreso INTEGER DEFAULT 0,
    ultimaRecompensa TEXT DEFAULT NULL,
    estado TEXT DEFAULT 'pendiente',
    fechaInicio TEXT DEFAULT NULL
  )`);
});

// ✅ Insertar productos si no existen
db.all("SELECT * FROM productos", (err, rows) => {
  if (rows.length === 0) {
    const productos = [
      ["Plan Premium", 30000, 7500],
      ["Inversión Oro", 60000, 17400],
      ["Inversión Platino", 120000, 39000],
      ["Inversión Diamante", 220000, 79000],
    ];
    productos.forEach(p =>
      db.run("INSERT INTO productos (nombre, monto, diario) VALUES (?, ?, ?)", p)
    );
  }
});

// ===== Rutas de archivos =====
app.get("/home", (_, res) => res.sendFile(path.join(__dirname, "public", "home.html")));
app.get("/admin", (_, res) => res.sendFile(path.join(__dirname, "public", "admin.html")));
app.get("/login", (_, res) => res.sendFile(path.join(__dirname, "public", "login.html")));

// ===== LOGIN / REGISTRO =====
app.post("/api/register", (req, res) => {
  const { name, phone, password } = req.body;
  db.run("INSERT INTO usuarios (name, phone, password) VALUES (?, ?, ?)",
    [name, phone, password],
    function (err) {
      if (err) return res.status(400).json({ error: "El usuario ya existe." });
      res.json({ phone, saldo: 0, ingresos: 0 });
    });
});

app.post("/api/login", (req, res) => {
  const { phone, password } = req.body;
  db.get("SELECT * FROM usuarios WHERE phone = ?", [phone], (err, row) => {
    if (!row) return res.status(404).json({ error: "Usuario no encontrado" });
    if (row.password !== password) return res.status(401).json({ error: "Contraseña incorrecta" });
    res.json({ phone: row.phone, saldo: row.saldo, ingresos: row.ingresos });
  });
});

// ===== PRODUCTOS =====
app.get("/api/productos", (_, res) => {
  db.all("SELECT * FROM productos", (err, rows) => res.json(rows));
});

// ===== COMPRAR =====
app.post("/api/comprar", (req, res) => {
  const { phone, productoId } = req.body;
  db.get("SELECT * FROM productos WHERE id = ?", [productoId], (err, p) => {
    if (!p) return res.status(404).json({ error: "Producto no encontrado" });
    db.run("INSERT INTO ordenes (phone, producto, monto) VALUES (?, ?, ?)",
      [phone, p.nombre, p.monto],
      err => {
        if (err) return res.status(500).json({ error: "Error al registrar orden" });
        res.json({ ok: true });
      });
  });
});

// ===== RETIROS =====
app.post("/api/withdraw", (req, res) => {
  const { phone, amount } = req.body;
  if (amount < 50000) return res.status(400).json({ error: "El monto mínimo de retiro es 50.000" });
  db.run("INSERT INTO retiros (phone, monto) VALUES (?, ?)", [phone, amount], err => {
    if (err) return res.status(500).json({ error: "Error al registrar retiro" });
    res.json({ ok: true });
  });
});

// ===== ADMIN LOGIN =====
app.post("/api/admin/login", (req, res) => {
  const { user, password } = req.body;
  if (user === "admin" && password === "admin1234") res.json({ ok: true });
  else res.status(401).json({ error: "Credenciales inválidas" });
});

// ===== PANEL ADMIN =====
app.get("/api/admin/usuarios", (req, res) => {
  db.all("SELECT * FROM usuarios", (err, rows) => {
    if (err) {
      console.error("Error al obtener usuarios:", err.message);
      return res.status(500).json({ error: "Error al obtener usuarios" });
    }
    res.json(rows);
  });
});

app.get("/api/admin/ordenes", (_, res) => {
  db.all("SELECT * FROM ordenes WHERE estado = 'pendiente'", (err, rows) => {
    if (err) return res.status(500).json({ error: "Error al obtener órdenes" });
    res.json(rows);
  });
});

app.post("/api/admin/ordenes/:id/accion", (req, res) => {
  const { accion } = req.body;
  const id = req.params.id;

  db.get("SELECT * FROM ordenes WHERE id = ?", [id], (err, orden) => {
    if (err) return res.status(500).json({ error: "Error al buscar orden" });
    if (!orden) return res.status(404).json({ error: "Orden no encontrada" });

    if (accion === "aprobar") {
      db.run("UPDATE ordenes SET estado = 'aprobada' WHERE id = ?", [id]);
      db.get("SELECT * FROM productos WHERE nombre = ?", [orden.producto], (err, prod) => {
        if (err || !prod) return;
        const fechaInicio = new Date().toISOString();
        db.run(
          `INSERT INTO inversiones (phone, producto, monto, diario, progreso, ultimaRecompensa, fechaInicio, estado)
           VALUES (?, ?, ?, ?, 0, NULL, ?, 'aprobada')`,
          [orden.phone, prod.nombre, prod.monto, prod.diario, fechaInicio]
        );
      });
    } else if (accion === "rechazar") {
      db.run("UPDATE ordenes SET estado = 'rechazada' WHERE id = ?", [id]);
    }

    res.json({ ok: true });
  });
});

app.get("/api/admin/retiros", (_, res) => {
  db.all("SELECT * FROM retiros WHERE estado = 'pendiente'", (err, rows) => {
    if (err) return res.status(500).json({ error: "Error al obtener retiros" });
    res.json(rows);
  });
});

app.post("/api/admin/retiros/:id/accion", (req, res) => {
  const { accion } = req.body;
  const id = req.params.id;

  db.get("SELECT * FROM retiros WHERE id = ?", [id], (err, ret) => {
    if (!ret) return res.status(404).json({ error: "Retiro no encontrado" });

    if (accion === "aprobar") {
      db.run("UPDATE usuarios SET saldo = saldo - ? WHERE phone = ?", [ret.monto, ret.phone]);
      db.run("UPDATE retiros SET estado = 'aprobado' WHERE id = ?", [id]);
    } else {
      db.run("UPDATE retiros SET estado = 'rechazado' WHERE id = ?", [id]);
    }
    res.json({ ok: true });
  });
});

// ===== CLIENTE: OBTENER INVERSIONES =====
app.get("/api/inversiones/:phone", (req, res) => {
  const { phone } = req.params;
  db.all("SELECT * FROM inversiones WHERE phone = ? AND estado = 'aprobada'", [phone], (err, rows) => {
    if (err) return res.status(500).json({ error: "Error al obtener inversiones" });
    res.json(rows);
  });
});

// ===== CLIENTE: RECLAMAR SUBSIDIO =====
app.post("/api/inversiones/reclamar", (req, res) => {
  const { phone, id } = req.body;
  const hoy = new Date().toISOString().split("T")[0];

  db.get("SELECT * FROM inversiones WHERE id = ?", [id], (err, inv) => {
    if (err || !inv) {
      return res.status(400).json({ error: "Inversión no encontrada" });
    }

    if (inv.ultimaRecompensa === hoy) {
      return res.status(400).json({ error: "Ya reclamaste el subsidio diario hoy." });
    }

    if (inv.progreso < 100) {
      return res.status(400).json({ error: "El subsidio solo se puede reclamar cuando la barra esté al 100%." });
    }

    db.run("UPDATE usuarios SET saldo = saldo + ? WHERE phone = ?", [inv.diario, phone]);
    db.run("UPDATE inversiones SET ultimaRecompensa = ?, progreso = 0 WHERE id = ?", [hoy, id], (err2) => {
      if (err2) {
        return res.status(500).json({ error: "Error al actualizar la inversión" });
      }
      res.json({ success: true, monto: inv.diario });
    });
  });
});

// ===== ACTUALIZACIÓN AUTOMÁTICA DEL PROGRESO =====
setInterval(() => {
  const ahora = Date.now();
  db.all("SELECT * FROM inversiones WHERE estado = 'aprobada'", (err, inversiones) => {
    if (err) return console.error("❌ Error al actualizar progreso:", err);
    inversiones.forEach(inv => {
      if (!inv.fechaInicio) return;
      const inicio = new Date(inv.fechaInicio).getTime();
      const diferenciaMs = ahora - inicio;
      const progreso = Math.min((diferenciaMs / (24 * 60 * 60 * 1000)) * 100, 100);
      db.run("UPDATE inversiones SET progreso = ? WHERE id = ?", [progreso.toFixed(2), inv.id]);
    });
  });
}, 1000); // cada segundo

app.listen(PORT, () => console.log(`🚀 Servidor corriendo en puerto ${PORT}`));
