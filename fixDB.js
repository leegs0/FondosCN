const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("data.db");

db.serialize(() => {
  db.run("ALTER TABLE inversiones ADD COLUMN estado TEXT DEFAULT 'pendiente'", err => {
    if (err) {
      console.log("⚠️ La columna 'estado' ya existe o hubo un error:", err.message);
    } else {
      console.log("✅ Columna 'estado' agregada correctamente a la tabla inversiones.");
    }
  });
});

db.close();
