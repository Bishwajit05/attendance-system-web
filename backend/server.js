const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'super-secret-key-for-attendance-system'; // In production, use environment variables

const path = require('path');

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend')));

// -----------------------------------------------------
// Authentication Middleware
// -----------------------------------------------------
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) return res.status(403).json({ error: 'No token provided' });

  // Token usually comes as 'Bearer <token>'
  const tokenString = token.split(' ')[1] || token;

  jwt.verify(tokenString, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Unauthorized!' });
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  });
};

const verifyAdmin = (req, res, next) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Require Admin Role!' });
  }
  next();
};

const verifyTeacher = (req, res, next) => {
  if (req.userRole !== 'teacher' && req.userRole !== 'admin') {
    return res.status(403).json({ error: 'Require Teacher Role!' });
  }
  next();
};

// -----------------------------------------------------
// Authentication APIs
// -----------------------------------------------------

// Login API
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'User Not found.' });

    const passwordIsValid = bcrypt.compareSync(password, user.password);
    if (!passwordIsValid) return res.status(401).json({ error: 'Invalid Password!' });

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, {
      expiresIn: 86400 // 24 hours
    });

    res.status(200).json({
      id: user.id,
      name: user.name,
      role: user.role,
      email: user.email,
      accessToken: token
    });
  });
});

// -----------------------------------------------------
// Admin APIs
// -----------------------------------------------------

// --- Users (Admin) ---
// Get all users
app.get('/api/users', verifyToken, verifyAdmin, (req, res) => {
  db.all(`SELECT id, name, role, email FROM users`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Add a new user
app.post('/api/users', verifyToken, verifyAdmin, (req, res) => {
  const { name, role, email, password } = req.body;
  if (!name || !role || !email || !password) return res.status(400).json({ error: 'All fields required' });

  const hashedPassword = bcrypt.hashSync(password, 10);
  db.run(`INSERT INTO users (name, role, email, password) VALUES (?, ?, ?, ?)`,
    [name, role, email, hashedPassword],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already exists' });
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ id: this.lastID, name, role, email });
    });
});

// Delete a user
app.delete('/api/users/:id', verifyToken, verifyAdmin, (req, res) => {
  const { id } = req.params;
  db.run(`DELETE FROM users WHERE id = ?`, id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'User deleted' });
  });
});

// --- Classes (Admin) ---
// Get all classes
app.get('/api/classes', verifyToken, verifyAdmin, (req, res) => {
  db.all(`
    SELECT classes.id, classes.name, users.name AS teacher_name 
    FROM classes 
    LEFT JOIN users ON classes.teacher_id = users.id`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create a class
app.post('/api/classes', verifyToken, verifyAdmin, (req, res) => {
  const { name, teacher_id } = req.body;
  db.run(`INSERT INTO classes (name, teacher_id) VALUES (?, ?)`, [name, teacher_id || null], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, name, teacher_id });
  });
});

// Delete a class
app.delete('/api/classes/:id', verifyToken, verifyAdmin, (req, res) => {
  db.run(`DELETE FROM classes WHERE id = ?`, req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Class deleted' });
  });
});

// --- Timetable & Circulars (Admin) ---
app.get('/api/circulars', verifyToken, (req, res) => {
  db.all(`SELECT * FROM circulars ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/circulars', verifyToken, verifyAdmin, (req, res) => {
  const { title, message } = req.body;
  const date = new Date().toISOString().split('T')[0]; // Current date
  db.run(`INSERT INTO circulars (title, message, date) VALUES (?, ?, ?)`, [title, message, date], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, title, message, date });
  });
});

app.delete('/api/circulars/:id', verifyToken, verifyAdmin, (req, res) => {
  db.run(`DELETE FROM circulars WHERE id = ?`, req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Circular deleted' });
  });
});

// Timetable Add
app.post('/api/timetable', verifyToken, verifyAdmin, (req, res) => {
  const { class_id, subject, time, teacher_id } = req.body;
  db.run(`INSERT INTO timetable (class_id, subject, time, teacher_id) VALUES (?, ?, ?, ?)`,
    [class_id, subject, time, teacher_id], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ id: this.lastID });
    });
});

// View all timetable (Admin)
app.get('/api/timetable', verifyToken, (req, res) => {
  db.all(`
    SELECT timetable.*, classes.name AS class_name, users.name AS teacher_name 
    FROM timetable 
    LEFT JOIN classes ON timetable.class_id = classes.id 
    LEFT JOIN users ON timetable.teacher_id = users.id`,
    [], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    });
});

// -----------------------------------------------------
// Teacher APIs
// -----------------------------------------------------

// View assigned classes
app.get('/api/teacher/classes', verifyToken, verifyTeacher, (req, res) => {
  const teacherId = req.userId;
  db.all(`SELECT * FROM classes WHERE teacher_id = ?`, [teacherId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Get students in a class
app.get('/api/teacher/classes/:class_id/students', verifyToken, verifyTeacher, (req, res) => {
  // Assuming all student users can be assigned to classes. In a real system, there's a M:N relation table.
  // For simplicity, we just fetch all users with role 'student' as potential class members,
  // or a system where students register for a class. We will fetch all students here to let teacher mark them.
  db.all(`SELECT id, name, email FROM users WHERE role = 'student'`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Mark attendance
app.post('/api/teacher/attendance', verifyToken, verifyTeacher, (req, res) => {
  const { class_id, date, records } = req.body; // records: [{student_id: 1, status: 'present'}, ...]

  if (!class_id || !date || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Missing required data' });
  }

  // Iterate over records and insert status. Using basic loop for simplicity.
  // In production, use transaction.
  const stmt = db.prepare(`INSERT INTO attendance (class_id, student_id, date, status) VALUES (?, ?, ?, ?)`);

  records.forEach(record => {
    stmt.run([class_id, record.student_id, date, record.status], (err) => {
      if (err) console.error('Failed to insert attendance:', err.message);
    });
  });

  stmt.finalize();
  res.status(201).json({ message: 'Attendance marked successfully' });
});

// View past attendance for a class
app.get('/api/teacher/attendance/:class_id', verifyToken, verifyTeacher, (req, res) => {
  const { class_id } = req.params;
  const { date } = req.query; // optional date filter

  let query = `
    SELECT attendance.*, users.name AS student_name 
    FROM attendance 
    JOIN users ON attendance.student_id = users.id 
    WHERE attendance.class_id = ?`;
  let params = [class_id];

  if (date) {
    query += ` AND attendance.date = ?`;
    params.push(date);
  }

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// -----------------------------------------------------
// Student APIs
// -----------------------------------------------------

// Get their attendance percentage and records
app.get('/api/student/attendance', verifyToken, (req, res) => {
  const studentId = req.userId;
  db.all(`
    SELECT attendance.*, classes.name AS class_name 
    FROM attendance 
    JOIN classes ON attendance.class_id = classes.id 
    WHERE attendance.student_id = ?`,
    [studentId], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      const total = rows.length;
      const present = rows.filter(r => r.status === 'present').length;
      const percentage = total === 0 ? 0 : ((present / total) * 100).toFixed(2);

      res.json({ records: rows, summary: { total, present, percentage } });
    });
});

// Timetable & Circulars reuse the general GET APIs (accessible via verifyToken)

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
