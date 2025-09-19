// app.js
const express = require("express");
const app = express();
const db = require("./db"); // conexión a MySQL
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");



app.use(express.json()); // para leer JSON en las peticiones

// 📌 Ruta de prueba
app.get("/", (req, res) => {
  res.send("🚀 Servidor corriendo");
});

// 📌 Registrar usuario
app.post("/usuarios", async (req, res) => {
  const { nombre, email, cedula, celular, contrasena, rol } = req.body;

  try {
    const hashedPassword = await bcrypt.hash(contrasena, 10);

    const query = `
      INSERT INTO usuarios (nombre, email, cedula, celular, contrasena, rol)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(query, [nombre, email, cedula, celular, hashedPassword, rol], (err, results) => {
      if (err) return res.status(500).json({ error: err.sqlMessage });

      res.status(201).json({ 
        message: "✅ Usuario creado correctamente", 
        id: results.insertId 
      });
    });
  } catch (error) {
    res.status(500).json({ error: "❌ Error en el servidor" });
  }
});

// 📌 Listar todos los usuarios
app.get("/usuarios", (req, res) => {
  const query = "SELECT id, nombre, email, cedula, celular, rol, fecha_registro FROM usuarios";
  db.query(query, (err, results) => {
    if (err) return res.status(500).json({ error: err.sqlMessage });
    res.json(results);
  });
});

// 📌 Actualizar usuario por ID
app.put("/usuarios/:id", (req, res) => {
  const { id } = req.params;
  const { nombre, email, celular, rol } = req.body;

  const query = `
    UPDATE usuarios 
    SET nombre = ?, email = ?, celular = ?, rol = ?
    WHERE id = ?
  `;

  db.query(query, [nombre, email, celular, rol, id], (err, results) => {
    if (err) return res.status(500).json({ error: err.sqlMessage });

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "❌ Usuario no encontrado" });
    }

    res.json({ message: "✅ Usuario actualizado correctamente" });
  });
});

// 📌 Eliminar usuario por ID
app.delete("/usuarios/:id", (req, res) => {
  const { id } = req.params;

  const query = "DELETE FROM usuarios WHERE id = ?";
  db.query(query, [id], (err, results) => {
    if (err) return res.status(500).json({ error: err.sqlMessage });

    if (results.affectedRows === 0) {
      return res.status(404).json({ error: "❌ Usuario no encontrado" });
    }

    res.json({ message: "✅ Usuario eliminado correctamente" });
  });
});

// 📌 Inicio de sesión
app.post("/login", (req, res) => {
  const { email, contrasena } = req.body;

  const query = `SELECT * FROM usuarios WHERE email = ?`;
  db.query(query, [email], async (err, results) => {
    if (err) return res.status(500).json({ error: err.sqlMessage });

    if (results.length === 0) {
      return res.status(401).json({ error: "❌ Usuario no encontrado" });
    }

    const usuario = results[0];
    const match = await bcrypt.compare(contrasena, usuario.contrasena);

    if (!match) {
      return res.status(401).json({ error: "❌ Contraseña incorrecta" });
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol },
      "mi_secreto", // clave secreta
      { expiresIn: "1h" }
    );

    res.json({
      message: "✅ Autenticación satisfactoria",
      token,
    });
  });
});

// 📌 Iniciar servidor
app.listen(3000, () => {
  console.log("🚀 Servidor corriendo en http://localhost:3000");
});


// Middleware para verificar el token
function verificarToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(403).json({ error: "❌ Token no proporcionado" });
  }

  const token = authHeader.split(" ")[1]; // "Bearer <token>"

  jwt.verify(token, "mi_secreto", (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: "❌ Token inválido o expirado" });
    }

    req.usuario = decoded; // Guardamos los datos del usuario en la request
    next();
  });
}

// 📌 Ruta protegida
app.get("/perfil", verificarToken, (req, res) => {
  res.json({
    message: "✅ Accediste al perfil protegido",
    usuario: req.usuario
  });
});
