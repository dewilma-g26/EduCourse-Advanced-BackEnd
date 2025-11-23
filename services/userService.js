const db = require('../db');
const bcrypt = require('bcrypt');

exports.register = async (data) => {
  const hashedPassword = await bcrypt.hash(data.password, 10);

  const sql = `
    INSERT INTO users (fullname, username, email, password)
    VALUES (?, ?, ?, ?)
  `;

  const values = [
    data.fullname,
    data.username,
    data.email,
    hashedPassword
  ];

  return new Promise((resolve, reject) => {
    db.query(sql, values, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};