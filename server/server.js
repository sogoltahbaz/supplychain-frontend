require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { fetch, FormData } = require("undici");
const { Blob } = require("buffer");
const messageRoutes = require("./routes/messageRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const adminMessageRoutes = require("./routes/adminMessageRoutes");

const upload = multer({ storage: multer.memoryStorage() });
const app = express();

app.use(cors({ origin: ["http://localhost:3000"], credentials: false }));
app.use(express.json({ limit: "15mb" }));

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/messages", messageRoutes);
app.use("/api/feedbacks", feedbackRoutes); 
app.use("/api/admin/messages", adminMessageRoutes);

const API_UPLOAD = "https://api.lighthouse.storage/api/v0/add";

function authHeader() {
  const k = process.env.LIGHTHOUSE_API_KEY;
  if (!k) throw new Error("Missing LIGHTHOUSE_API_KEY");
  return `Bearer ${k}`;
}

function withTimeout(ms = 300000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, clear: () => clearTimeout(timer) };
}

app.post("/ipfs/add", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "file is required" });
    const form = new FormData();
    form.append(
      "file",
      new Blob([req.file.buffer], { type: req.file.mimetype || "application/octet-stream" }),
      req.file.originalname || "upload.bin"
    );
    const { signal, clear } = withTimeout();
    const r = await fetch(API_UPLOAD, {
      method: "POST",
      headers: { Authorization: authHeader() },
      body: form,
      signal,
    });
    clear();
    const out = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status).json(out);
    const cid = out?.Hash || out?.hash || out?.cid || out?.value?.cid;
    if (!cid) return res.status(500).json({ error: "No CID in response" });
    res.json({ uri: `ipfs://${cid}`, cid });
  } catch (e) {
    res.status(500).json({ error: e.message || "Upload failed" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
