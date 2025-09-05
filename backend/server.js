const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

// Run migrations
const migrationsDir = path.join(__dirname, "migrations");
fs.readdirSync(migrationsDir).forEach(file => {
  const migration = fs.readFileSync(path.join(migrationsDir, file), "utf8");
  db.exec(migration);
});


const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Ensure uploads folder exists
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// ✅ DB setup
const db = new Database("./recordings.db");

// Create table if not exists
db.prepare(`
  CREATE TABLE IF NOT EXISTS recordings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT,
    size INTEGER,
    createdAt TEXT
  )
`).run();

// ✅ Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Always save as .webm for consistency
    cb(null, Date.now() + ".webm");
  },
});

const upload = multer({ storage });

// ✅ Routes

// Upload recording
app.post("/api/recordings", upload.single("recording"), (req, res) => {
  try {
    const { file } = req;
    if (!file) return res.status(400).json({ message: "No file uploaded" });

    const createdAt = new Date().toISOString();

    const stmt = db.prepare(
      "INSERT INTO recordings (filename, size, createdAt) VALUES (?, ?, ?)"
    );
    const info = stmt.run(file.filename, file.size, createdAt);

    res.json({
      success: true,
      id: info.lastInsertRowid,
      filename: file.filename,
      size: file.size,
      createdAt,
      url: `/uploads/${file.filename}`,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ success: false, message: "Upload failed" });
  }
});

// List recordings
app.get("/api/recordings", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM recordings ORDER BY createdAt DESC").all();
    res.json(rows.map(r => ({ ...r, url: `/uploads/${r.filename}` })));
  } catch (error) {
    console.error("Fetch list error:", error);
    res.status(500).json({ message: "Failed to fetch recordings" });
  }
});

// Fetch single recording
app.get("/api/recordings/:id", (req, res) => {
  try {
    const id = req.params.id;
    const row = db.prepare("SELECT * FROM recordings WHERE id = ?").get(id);

    if (!row) return res.status(404).json({ message: "Not found" });

    res.sendFile(path.join(uploadDir, row.filename));
  } catch (error) {
    console.error("Fetch error:", error);
    res.status(500).json({ message: "Failed to fetch recording" });
  }
});

app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));


