const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'educourse_db',
});

db.connect((err) => {
  if (err) {
    console.log('Koneksi gagal:', err);
  } else {
    console.log('Terhubung ke MySQL (db.js)');
  }
});

module.exports = db;