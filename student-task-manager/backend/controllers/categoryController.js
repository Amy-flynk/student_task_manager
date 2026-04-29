const { pool } = require("../db");

async function list(req, res) {
  try {
    const result = await pool.query(
      `SELECT category_id, category_name
       FROM categories
       ORDER BY category_name ASC`
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to list categories" });
  }
}

module.exports = {
  list,
};
