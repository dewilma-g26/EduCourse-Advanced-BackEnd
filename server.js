const express = require("express");
const mysql = require("./db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const authMiddleware = require("./src/middleware/authMiddleware");
const { SECRET_KEY } = require("./config"); 
const nodemailer = require("nodemailer");
const { v4: uuidv4 } = require("uuid");
const multer = require("multer");
const path = require("path");

const app = express();
app.use(express.json());

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Hanya file gambar yang diperbolehkan"));
  }
};

const upload = multer({ storage, fileFilter });

app.post("/register", async (req, res) => {
  try {
    const { fullname, username, email, password } = req.body;
    if (!fullname || !username || !email || !password) {
      return res.status(400).json({ message: "Semua field wajib diisi" });
    }

    const hash = await bcrypt.hash(password, 10);
    const verificationToken = uuidv4();

    const sql = `INSERT INTO users (fullname, username, email, password, verification_token) VALUES (?, ?, ?, ?, ?)`;
    mysql.query(sql, [fullname, username, email, hash, verificationToken], async (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(400).json({ message: "Email sudah digunakan" });
        }
        return res.status(500).json({ message: "Gagal register", error: err });
      }

      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        auth: {
          user: "EMAIL_KAMU@gmail.com", 
          pass: "PASSWORD_EMAIL_KAMU", 
        },
      });

      const mailOptions = {
        from: '"EduCourse" <EMAIL_KAMU@gmail.com>',
        to: email,
        subject: "Verifikasi Email EduCourse",
        html: `
          <h3>Halo ${fullname}</h3>
          <p>Silahkan klik link berikut untuk memverifikasi email Anda:</p>
          <a href="http://localhost:3000/verify-email?token=${verificationToken}">Verifikasi Email</a>
        `,
      };

      transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
          console.log(error);
        } else {
          console.log("Email terkirim: " + info.response);
        }
      });

      res.status(201).json({
        message: "Register berhasil. Silakan cek email untuk verifikasi",
        userId: result.insertId,
      });
    });
  } catch (error) {
    res.status(500).json({ message: "Error server", error });
  }
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const sql = `SELECT * FROM users WHERE email = ?`;
  mysql.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ message: "Error server" });
    if (results.length === 0)
      return res.status(401).json({ message: "Email atau password salah" });

    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) return res.status(401).json({ message: "Email atau password salah" });

    const token = jwt.sign({ id: user.id, email: user.email }, SECRET_KEY, { expiresIn: "1h" });

    res.json({ message: "Login berhasil", token });
  });
});

app.get("/verify-email", (req, res) => {
  const { token } = req.query;

  if (!token) return res.status(400).json({ message: "Token diperlukan" });

  const sql = "SELECT * FROM users WHERE verification_token = ?";
  mysql.query(sql, [token], (err, results) => {
    if (err) return res.status(500).json({ message: "Error server", error: err });
    if (results.length === 0) return res.status(400).json({ message: "Invalid Verification Token" });

    const user = results[0];

    const updateSql = "UPDATE users SET is_verified = 1, verification_token = NULL WHERE id = ?";
    mysql.query(updateSql, [user.id], (err2) => {
      if (err2) return res.status(500).json({ message: "Error server", error: err2 });

      res.json({ message: "Email Verified Successfully" });
    });
  });
});

app.get("/courses", authMiddleware.verifyToken, (req, res) => {
  const { topic, sortBy, search } = req.query;

  let sql = "SELECT * FROM kelas";
  let params = [];
  let conditions = [];

  if (topic) {
    conditions.push("id_kategori = ?");
    params.push(topic);
  }

  if (search) {
    conditions.push("nama_kelas LIKE ?");
    params.push(`%${search}%`);
  }

  if (conditions.length > 0) sql += " WHERE " + conditions.join(" AND ");
  if (sortBy) sql += ` ORDER BY ${mysql.escapeId(sortBy)} ASC`;

  mysql.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ message: "Gagal mengambil data", error: err });

    res.json({ message: "Data berhasil diambil", data: results });
  });
});

app.post("/upload", authMiddleware.verifyToken, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ message: "File tidak ditemukan" });

  res.status(200).json({
    message: "File berhasil diupload",
    file: req.file.filename,
    path: req.file.path
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});