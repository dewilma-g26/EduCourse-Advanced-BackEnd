const db = require('../db');

exports.getAllCourses = () => {
  return new Promise((resolve, reject) => {
    db.query("SELECT * FROM kelas", (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

exports.getCourseById = (id) => {
  return new Promise((resolve, reject) => {
    db.query("SELECT * FROM kelas WHERE id_kelas = ?", [id], (err, result) => {
      if (err) reject(err);
      else resolve(result[0]);
    });
  });
};

exports.addCourse = (data) => {
  const sql = "INSERT INTO kelas (id_tutor, id_kategori, nama_kelas, deskripsi, harga, thumbnail, tingkat) VALUES (?, ?, ?, ?, ?, ?, ?)";
  const values = [
    data.id_tutor,
    data.id_kategori,
    data.nama_kelas,
    data.deskripsi,
    data.harga,
    data.thumbnail,
    data.tingkat
  ];

  return new Promise((resolve, reject) => {
    db.query(sql, values, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

exports.updateCourse = (id, data) => {
  const sql = "UPDATE kelas SET ? WHERE id_kelas = ?";

  return new Promise((resolve, reject) => {
    db.query(sql, [data, id], (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};

exports.deleteCourse = (id) => {
  return new Promise((resolve, reject) => {
    db.query("DELETE FROM kelas WHERE id_kelas = ?", [id], (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
};