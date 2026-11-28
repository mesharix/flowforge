// Encrypted credentials vault. Stores each user's API keys / tokens for the
// services they want to automate. Values are AES-256-GCM encrypted at rest;
// only the backend can decrypt them, and they NEVER pass through the LLM.

import db from "./db.js";
import {
  randomUUID,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHash,
} from "node:crypto";

const SECRET = process.env.APP_SECRET || "dev-insecure-secret";
const KEY = createHash("sha256").update(SECRET + "::flowforge-vault-v1").digest(); // 32 bytes

db.exec(`
  CREATE TABLE IF NOT EXISTS connections (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL,
    label TEXT NOT NULL,
    data TEXT NOT NULL,           -- AES-256-GCM encrypted JSON
    n8n_credential_id TEXT,       -- cached id of the n8n credential once provisioned
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_conn_user ON connections(user_id);
`);

function encrypt(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", KEY, iv);
  const pt = Buffer.from(JSON.stringify(value), "utf8");
  const ct = Buffer.concat([cipher.update(pt), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString("base64");
}
function decrypt(b64) {
  const buf = Buffer.from(b64, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const ct = buf.subarray(28);
  const dec = createDecipheriv("aes-256-gcm", KEY, iv);
  dec.setAuthTag(tag);
  const pt = Buffer.concat([dec.update(ct), dec.final()]);
  return JSON.parse(pt.toString("utf8"));
}

export function addConnection(userId, provider, label, data) {
  const id = randomUUID();
  db.prepare(
    "INSERT INTO connections (id,user_id,provider,label,data,created_at) VALUES (?,?,?,?,?,?)"
  ).run(id, userId, provider, label, encrypt(data), Date.now());
  return { id, provider, label };
}

export function listConnections(userId) {
  return db
    .prepare(
      "SELECT id, provider, label, n8n_credential_id, created_at FROM connections WHERE user_id=? ORDER BY created_at DESC"
    )
    .all(userId);
}

export function deleteConnection(userId, id) {
  db.prepare("DELETE FROM connections WHERE user_id=? AND id=?").run(userId, id);
}

// Internal — returns the decrypted value. Never expose this through the LLM.
export function getDecrypted(userId, id) {
  const r = db.prepare("SELECT * FROM connections WHERE user_id=? AND id=?").get(userId, id);
  if (!r) return null;
  return { id: r.id, provider: r.provider, label: r.label, data: decrypt(r.data), n8n_credential_id: r.n8n_credential_id };
}

// Internal — most-recent connection for a given provider.
export function getDecryptedByProvider(userId, provider) {
  const r = db
    .prepare(
      "SELECT * FROM connections WHERE user_id=? AND provider=? ORDER BY created_at DESC LIMIT 1"
    )
    .get(userId, provider);
  if (!r) return null;
  return { id: r.id, provider: r.provider, label: r.label, data: decrypt(r.data), n8n_credential_id: r.n8n_credential_id };
}

export function setN8nCredentialId(userId, id, n8nId) {
  db.prepare("UPDATE connections SET n8n_credential_id=? WHERE user_id=? AND id=?").run(
    n8nId,
    userId,
    id
  );
}
