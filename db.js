// db.js
const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',   // servidor MySQL
  user: 'root',        // tu usuario MySQL
  password: '12345_6*',        // tu clave
  database: 'urban_shop'  // tu base de datos
});

connection.connect((err) => {
  if (err) {
    console.error('❌ Error de conexión a MySQL:', err);
    return;
  }
  console.log('✅ Conectado a MySQL');
});

module.exports = connection;
