const { pool } = require("../db");

const ALLOWED_PRIORITY = new Set(["low", "medium", "high"]);
const ALLOWED_STATUS = new Set([
  "not_started",
  "in_progress",
  "completed",
  "late",
]);

const MAX_TITLE = 200;

const BASE_SELECT = `
SELECT
  a.assignment_id,
  a.title,
  a.description,
  a.due_date,
  a.priority,
  a.status,
  a.created_at,
  a.updated_at,
  c.course_id,
  c.course_name,
  c.instructor,
  cat.category_id,
  cat.category_name
FROM assignments a
JOIN courses c ON a.course_id = c.course_id
JOIN categories cat ON a.category_id = cat.category_id
WHERE a.user_id = $1
`;

function parsePositiveInt(value, field) {
  if (value === undefined || value === null || value === "") {
    return { error: `${field} is required` };
  }
  const n = Number.parseInt(value, 10);
  if (!Number.isInteger(n) || n < 1) {
    return { error: `${field} must be a positive integer` };
  }
  return { value: n };
}

function parseOptionalQueryInt(value, field) {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }
  const n = Number.parseInt(String(value), 10);
  if (!Number.isInteger(n) || n < 1) {
    return { ok: false, error: `Invalid ${field}` };
  }
  return { ok: true, value: n };
}

function isValidISODate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function normalizeDescription(description) {
  if (description === undefined || description === null) {
    return null;
  }
  if (typeof description !== "string") {
    return undefined;
  }
  const t = description.trim();
  return t.length === 0 ? null : t;
}

async function verifyCourseOwned(courseId, userId, res) {
  const r = await pool.query(
    `SELECT course_id
     FROM courses
     WHERE course_id = $1
       AND user_id = $2`,
    [courseId, userId]
  );
  if (r.rows.length === 0) {
    res.status(400).json({ error: "Invalid course_id" });
    return false;
  }
  return true;
}

async function verifyCategoryExists(categoryId, res) {
  const r = await pool.query(
    `SELECT category_id
     FROM categories
     WHERE category_id = $1`,
    [categoryId]
  );
  if (r.rows.length === 0) {
    res.status(400).json({ error: "Invalid category_id" });
    return false;
  }
  return true;
}

async function fetchAssignmentDetail(assignmentId, userId) {
  const result = await pool.query(
    `${BASE_SELECT} AND a.assignment_id = $2`,
    [userId, assignmentId]
  );
  return result.rows[0] ?? null;
}

function validateAssignmentPayload(body, res) {
  const c = parsePositiveInt(body.course_id, "course_id");
  if (c.error) {
    res.status(400).json({ error: c.error });
    return null;
  }
  const cat = parsePositiveInt(body.category_id, "category_id");
  if (cat.error) {
    res.status(400).json({ error: cat.error });
    return null;
  }

  if (typeof body.title !== "string" || body.title.trim().length === 0) {
    res.status(400).json({ error: "title is required" });
    return null;
  }
  const title = body.title.trim();
  if (title.length > MAX_TITLE) {
    res.status(400).json({ error: "title must be at most 200 characters" });
    return null;
  }

  const description = normalizeDescription(body.description);
  if (description === undefined) {
    res.status(400).json({ error: "description must be a string when provided" });
    return null;
  }

  if (typeof body.due_date !== "string" || !isValidISODate(body.due_date)) {
    res.status(400).json({ error: "due_date must be a valid YYYY-MM-DD date" });
    return null;
  }

  if (typeof body.priority !== "string" || !ALLOWED_PRIORITY.has(body.priority)) {
    res.status(400).json({
      error: "priority must be one of: low, medium, high",
    });
    return null;
  }
  if (typeof body.status !== "string" || !ALLOWED_STATUS.has(body.status)) {
    res.status(400).json({
      error:
        "status must be one of: not_started, in_progress, completed, late",
    });
    return null;
  }

  return {
    course_id: c.value,
    category_id: cat.value,
    title,
    description,
    due_date: body.due_date,
    priority: body.priority,
    status: body.status,
  };
}

async function create(req, res) {
  try {
    const userId = req.user.user_id;
    const payload = validateAssignmentPayload(req.body, res);
    if (!payload) return;

    if (!(await verifyCourseOwned(payload.course_id, userId, res))) return;
    if (!(await verifyCategoryExists(payload.category_id, res))) return;

    const result = await pool.query(
      `INSERT INTO assignments
        (user_id, course_id, category_id, title, description, due_date, priority, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING assignment_id, user_id, course_id, category_id, title, description, due_date, priority, status, created_at, updated_at`,
      [
        userId,
        payload.course_id,
        payload.category_id,
        payload.title,
        payload.description,
        payload.due_date,
        payload.priority,
        payload.status,
      ]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === "23514") {
      return res.status(400).json({ error: "Invalid priority or status" });
    }
    console.error(err);
    return res.status(500).json({ error: "Failed to create assignment" });
  }
}

async function list(req, res) {
  try {
    const userId = req.user.user_id;
    const { status, priority, course_id, category_id } = req.query;

    if (status !== undefined && status !== "" && !ALLOWED_STATUS.has(status)) {
      return res.status(400).json({ error: "Invalid status filter" });
    }
    if (
      priority !== undefined &&
      priority !== "" &&
      !ALLOWED_PRIORITY.has(priority)
    ) {
      return res.status(400).json({ error: "Invalid priority filter" });
    }

    const courseFilter = parseOptionalQueryInt(course_id, "course_id");
    if (!courseFilter.ok) {
      return res.status(400).json({ error: courseFilter.error });
    }
    const categoryFilter = parseOptionalQueryInt(category_id, "category_id");
    if (!categoryFilter.ok) {
      return res.status(400).json({ error: categoryFilter.error });
    }

    let sql = BASE_SELECT;
    const params = [userId];
    let i = 2;

    if (status !== undefined && status !== "") {
      sql += ` AND a.status = $${i}`;
      params.push(status);
      i += 1;
    }
    if (priority !== undefined && priority !== "") {
      sql += ` AND a.priority = $${i}`;
      params.push(priority);
      i += 1;
    }
    if (courseFilter.value !== null) {
      sql += ` AND a.course_id = $${i}`;
      params.push(courseFilter.value);
      i += 1;
    }
    if (categoryFilter.value !== null) {
      sql += ` AND a.category_id = $${i}`;
      params.push(categoryFilter.value);
      i += 1;
    }

    sql += ` ORDER BY a.due_date ASC, a.created_at DESC`;

    const result = await pool.query(sql, params);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to list assignments" });
  }
}

async function getOne(req, res) {
  try {
    const parsed = parsePositiveInt(req.params.id, "assignment id");
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const userId = req.user.user_id;
    const row = await fetchAssignmentDetail(parsed.value, userId);
    if (!row) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json(row);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load assignment" });
  }
}

async function update(req, res) {
  try {
    const parsed = parsePositiveInt(req.params.id, "assignment id");
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const assignmentId = parsed.value;
    const userId = req.user.user_id;

    const existing = await fetchAssignmentDetail(assignmentId, userId);
    if (!existing) {
      return res.status(404).json({ error: "Not found" });
    }

    const payload = validateAssignmentPayload(req.body, res);
    if (!payload) return;

    if (!(await verifyCourseOwned(payload.course_id, userId, res))) return;
    if (!(await verifyCategoryExists(payload.category_id, res))) return;

    const upd = await pool.query(
      `UPDATE assignments
       SET course_id = $1,
           category_id = $2,
           title = $3,
           description = $4,
           due_date = $5,
           priority = $6,
           status = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE assignment_id = $8
         AND user_id = $9
       RETURNING assignment_id`,
      [
        payload.course_id,
        payload.category_id,
        payload.title,
        payload.description,
        payload.due_date,
        payload.priority,
        payload.status,
        assignmentId,
        userId,
      ]
    );

    if (upd.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }

    const row = await fetchAssignmentDetail(assignmentId, userId);
    return res.json(row);
  } catch (err) {
    if (err.code === "23514") {
      return res.status(400).json({ error: "Invalid priority or status" });
    }
    console.error(err);
    return res.status(500).json({ error: "Failed to update assignment" });
  }
}

async function remove(req, res) {
  try {
    const parsed = parsePositiveInt(req.params.id, "assignment id");
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const userId = req.user.user_id;

    const result = await pool.query(
      `DELETE FROM assignments
       WHERE assignment_id = $1
         AND user_id = $2
       RETURNING assignment_id`,
      [parsed.value, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete assignment" });
  }
}

module.exports = {
  create,
  list,
  getOne,
  update,
  remove,
};
