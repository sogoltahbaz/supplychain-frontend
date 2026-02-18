const { fetch, FormData } = require("undici");
const { Blob } = require("buffer");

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

module.exports = { fetch, FormData, Blob, API_UPLOAD, authHeader, withTimeout };