const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { pool } = require("../db");

const BCRYPT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 6;

function signToken(user_id, email) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error("JWT_SECRET is not configured");
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign({ user_id, email }, secret, { expiresIn: "7d" });
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!isNonEmptyString(name)) {
      return res.status(400).json({ error: "Name is required" });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ error: "Name must be at most 100 characters" });
    }
    if (!isNonEmptyString(email)) {
      return res.status(400).json({ error: "Email is required" });
    }
    if (!isNonEmptyString(password)) {
      return res.status(400).json({ error: "Password is required" });
    }

    const emailNorm = email.trim().toLowerCase();
    if (!isValidEmailFormat(emailNorm)) {
      return res.status(400).json({ error: "Invalid email format" });
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return res
        .status(400)
        .json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }

    const dup = await pool.query(
      `SELECT user_id FROM users WHERE email = $1`,
      [emailNorm]
    );
    if (dup.rows.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const insert = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING user_id, name, email, created_at`,
      [name.trim(), emailNorm, password_hash]
    );

    const user = insert.rows[0];
    const token = signToken(user.user_id, user.email);

    return res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Email already registered" });
    }
    if (err.statusCode === 500) {
      return res.status(500).json({ error: "Server configuration error" });
    }
    console.error(err);
    return res.status(500).json({ error: "Registration failed" });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!isNonEmptyString(email)) {
      return res.status(400).json({ error: "Email is required" });
    }
    if (!isNonEmptyString(password)) {
      return res.status(400).json({ error: "Password is required" });
    }

    const emailNorm = email.trim().toLowerCase();
    if (!isValidEmailFormat(emailNorm)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    const result = await pool.query(
      `SELECT user_id, name, email, password_hash, created_at
       FROM users
       WHERE email = $1`,
      [emailNorm]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const row = result.rows[0];
    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = {
      user_id: row.user_id,
      name: row.name,
      email: row.email,
      created_at: row.created_at,
    };
    const token = signToken(user.user_id, user.email);

    return res.json({ user, token });
  } catch (err) {
    if (err.statusCode === 500) {
      return res.status(500).json({ error: "Server configuration error" });
    }
    console.error(err);
    return res.status(500).json({ error: "Login failed" });
  }
}

async function me(req, res) {
  try {
    const { user_id } = req.user;

    const result = await pool.query(
      `SELECT user_id, name, email, created_at
       FROM users
       WHERE user_id = $1`,
      [user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load user" });
  }
}

module.exports = {
  register,
  login,
  me,
};
