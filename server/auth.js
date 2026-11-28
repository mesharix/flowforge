// Authentication: signup, login, JWT cookie, and route protection.

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { insertUser, getUserByEmail, getTokenVersion, getUserById } from "./db.js";

const SECRET = process.env.APP_SECRET || "dev-insecure-secret-change-me";
const COOKIE = "ff_token";
const MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days
const MIN_PASSWORD = 8;

// Shared password policy — used by signup, reset, and change-password.
export function validatePassword(password) {
  if (!password || password.length < MIN_PASSWORD)
    throw new Error(`Password must be at least ${MIN_PASSWORD} characters.`);
}

export function signup(email, password) {
  email = String(email || "").trim().toLowerCase();
  if (!email || !email.includes("@")) throw new Error("Please enter a valid email.");
  validatePassword(password);
  if (getUserByEmail(email)) throw new Error("An account with this email already exists.");
  const hash = bcrypt.hashSync(password, 10);
  return insertUser(email, hash);
}

export function login(email, password) {
  email = String(email || "").trim().toLowerCase();
  const u = getUserByEmail(email);
  if (!u || !bcrypt.compareSync(String(password || ""), u.password_hash)) {
    throw new Error("Invalid email or password.");
  }
  return { id: u.id, email: u.email };
}

export function issueToken(user) {
  // Embed the current token_version. "Log out everywhere" bumps it in the DB,
  // which invalidates every previously-issued JWT on the next request.
  const tv = getTokenVersion(user.id);
  return jwt.sign({ id: user.id, email: user.email, tv }, SECRET, { expiresIn: "30d" });
}
export function setAuthCookie(res, token) {
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", maxAge: MAX_AGE });
}
export function clearAuthCookie(res) {
  res.clearCookie(COOKIE);
}

export function currentUser(req) {
  const token = req.cookies?.[COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, SECRET);
    // The user must still exist — a deleted account's JWT must not authenticate.
    const row = getUserById(payload.id);
    if (!row) return null;
    // Reject tokens issued before the user's current token_version (logout-all).
    // Tokens minted before this feature have no `tv`; treat them as version 0.
    if ((payload.tv ?? 0) !== getTokenVersion(payload.id)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ error: "Not authenticated" });
  req.user = u;
  next();
}
