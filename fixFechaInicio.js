const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("data.db");

db.serialize(() => {
  db.run("ALTER TABLE inversiones ADD COLUMN fechaInicio TEXT", (err) => {
    if (err) {
      console.log("⚠️ La columna 'fechaInicio' ya existe o hubo un error:", err.message);
    } else {
      console.log("✅ Columna 'fechaInicio' añadida correctamente.");
    }
  });
});

db.close();
