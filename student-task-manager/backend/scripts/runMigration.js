const fs = require("fs");
const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const { pool } = require("../db");

async function run() {
  const sqlPath = path.join(__dirname, "..", "sql", "001_init.sql");

  if (!fs.existsSync(sqlPath)) {
    console.error("Migration file not found:", sqlPath);
    process.exitCode = 1;
    await pool.end();
    return;
  }

  const sql = fs.readFileSync(sqlPath, "utf8");
  let client;
  try {
    client = await pool.connect();
    console.log("Running migration: 001_init.sql");
    await client.query("BEGIN");
    await client.query(sql);
    await client.query("COMMIT");
    console.log("Migration completed successfully.");
  } catch (err) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }
    process.exitCode = 1;
    const message =
      err.message ||
      (err.errors && err.errors.map((e) => e.message).join("; ")) ||
      String(err);
    console.error("Migration failed:", message);
    if (err.code) console.error("Code:", err.code);
    if (err.detail) console.error("Detail:", err.detail);
    if (err.position) console.error("Position:", err.position);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

run().then(() => {
  process.exit(process.exitCode ?? 0);
});
