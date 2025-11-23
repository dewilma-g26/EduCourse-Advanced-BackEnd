const db = require('../db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

exports.login = (email, password) => {
  return new Promise((resolve, reject) => {
    
    db.query("SELECT * FROM users WHERE email = ?", [email], async (err, result) => {
      if (err) return reject(err);

      if (result.length === 0) {
        return reject({ message: "Email atau password salah" });
      }

      const user = result[0];

      const validPass = await bcrypt.compare(password, user.password);
      if (!validPass) return reject({ message: "Email atau password salah" });

      const token = jwt.sign(
        { id: user.id, email: user.email },
        "SECRET_KEY_KAMU",
        { expiresIn: "2h" }
      );

      resolve({ message: "Login berhasil", token });
    });
  });
};