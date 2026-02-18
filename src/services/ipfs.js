import { PINATA_API_KEY } from "../constants/constants";
import { PINATA_SECRET_KEY } from "../constants/constants";
const API_BASE = "https://api.pinata.cloud";

function withTimeout(ms = 300000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, clear: () => clearTimeout(timer) };
}

function ensureCid(json) {
  const cid = json?.cid || (typeof json?.IpfsHash === "string" ? json.IpfsHash : (typeof json?.uri === "string" ? json.uri.replace(/^ipfs:\/\//, "") : ""));
  if (!cid) throw new Error("Invalid response: missing cid");
  return cid;
}

export async function uploadFile_DANGER(file) {
  if (!(file instanceof Blob)) throw new Error("uploadFile_DANGER: file must be a File/Blob");
  const form = new FormData();
  form.append("file", file, file.name || "upload.bin");
  const { signal, clear } = withTimeout(300000);
  const res = await fetch(`${API_BASE}/pinning/pinFileToIPFS`, {
    method: "POST",
    headers: {
      "pinata_api_key": PINATA_API_KEY,
      "pinata_secret_api_key": PINATA_SECRET_KEY
    },
    body: form,
    signal
  }).catch((e) => {
    if (e.name === "AbortError") throw new Error("Upload timed out");
    throw e;
  });
  clear();
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  const cid = ensureCid(json);
  return `ipfs://${cid}`;
}

export async function uploadJSON_DANGER(obj) {
  const { signal, clear } = withTimeout(300000);
  const res = await fetch(`${API_BASE}/pinning/pinJSONToIPFS`, {
    method: "POST",
    headers: {
      "pinata_api_key": PINATA_API_KEY,
      "pinata_secret_api_key": PINATA_SECRET_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(obj ?? {}),
    signal,
  }).catch((e) => {
    if (e.name === "AbortError") throw new Error("Upload timed out");
    throw e;
  });
  clear();
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  const cid = ensureCid(json);
  return `ipfs://${cid}`;
}

export async function uploadDirectory_DANGER(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) throw new Error("entries required");
  const form = new FormData();
  for (const it of entries) {
    if (!it?.file) continue;
    form.append("file", it.file, it.path || it.file.name || "file.bin");
  }
  const { signal, clear } = withTimeout(300000);
  const res = await fetch(`${API_BASE}/pinning/pinFileToIPFS`, { method: "POST", body: form, signal }).catch((e) => {
    if (e.name === "AbortError") throw new Error("Upload timed out");
    throw e;
  });
  clear();
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  const cid = ensureCid(json);
  return `ipfs://${cid}`;
}

export function gatewayURL(cidOrUri, gateway = "pinata") {
  if (!cidOrUri) return "";
  const cid = cidOrUri.replace(/^ipfs:\/\//, "");
  if (gateway === "pinata") return `https://gateway.pinata.cloud/ipfs/${cid}`;
  if (gateway === "infura") return `https://${cid}.ipfs.infura-ipfs.io`;
  return `https://ipfs.io/ipfs/${cid}`;
}
