const { pool } = require("../db");

const MAX_COURSE_NAME = 150;
const MAX_INSTRUCTOR = 150;

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function parseCourseId(param) {
  const id = Number.parseInt(param, 10);
  if (!Number.isInteger(id) || id < 1) {
    return null;
  }
  return id;
}

function validateCourseName(course_name, res) {
  if (!isNonEmptyString(course_name)) {
    res.status(400).json({ error: "course_name is required" });
    return null;
  }
  const name = course_name.trim();
  if (name.length > MAX_COURSE_NAME) {
    res.status(400).json({ error: "course_name must be at most 150 characters" });
    return null;
  }
  return name;
}

/** @returns {string | null | undefined} null = explicit empty; undefined = invalid type */
function normalizeInstructor(instructor, res) {
  if (instructor === undefined) {
    return null;
  }
  if (instructor === null) {
    return null;
  }
  if (typeof instructor !== "string") {
    res.status(400).json({ error: "instructor must be a string" });
    return undefined;
  }
  const t = instructor.trim();
  if (t.length > MAX_INSTRUCTOR) {
    res.status(400).json({ error: "instructor must be at most 150 characters" });
    return undefined;
  }
  return t.length === 0 ? null : t;
}

async function create(req, res) {
  try {
    const userId = req.user.user_id;
    const { course_name, instructor } = req.body;

    const name = validateCourseName(course_name, res);
    if (name === null) return;

    const instructorVal = normalizeInstructor(instructor, res);
    if (instructorVal === undefined) return;

    const result = await pool.query(
      `INSERT INTO courses (user_id, course_name, instructor)
       VALUES ($1, $2, $3)
       RETURNING course_id, course_name, instructor, created_at`,
      [userId, name, instructorVal]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ error: "A course with this name already exists for your account" });
    }
    console.error(err);
    return res.status(500).json({ error: "Failed to create course" });
  }
}

async function list(req, res) {
  try {
    const userId = req.user.user_id;
    const result = await pool.query(
      `SELECT course_id, course_name, instructor, created_at
       FROM courses
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to list courses" });
  }
}

async function getOne(req, res) {
  try {
    const courseId = parseCourseId(req.params.id);
    if (courseId === null) {
      return res.status(400).json({ error: "Invalid course id" });
    }
    const userId = req.user.user_id;

    const result = await pool.query(
      `SELECT course_id, course_name, instructor, created_at
       FROM courses
       WHERE course_id = $1
         AND user_id = $2`,
      [courseId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load course" });
  }
}

async function update(req, res) {
  try {
    const courseId = parseCourseId(req.params.id);
    if (courseId === null) {
      return res.status(400).json({ error: "Invalid course id" });
    }
    const userId = req.user.user_id;
    const { course_name, instructor } = req.body;

    const name = validateCourseName(course_name, res);
    if (name === null) return;

    const instructorVal = normalizeInstructor(instructor, res);
    if (instructorVal === undefined) return;

    const result = await pool.query(
      `UPDATE courses
       SET course_name = $1,
           instructor = $2
       WHERE course_id = $3
         AND user_id = $4
       RETURNING course_id, course_name, instructor`,
      [name, instructorVal, courseId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ error: "A course with this name already exists for your account" });
    }
    console.error(err);
    return res.status(500).json({ error: "Failed to update course" });
  }
}

async function remove(req, res) {
  try {
    const courseId = parseCourseId(req.params.id);
    if (courseId === null) {
      return res.status(400).json({ error: "Invalid course id" });
    }
    const userId = req.user.user_id;

    const result = await pool.query(
      `DELETE FROM courses
       WHERE course_id = $1
         AND user_id = $2
       RETURNING course_id`,
      [courseId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete course" });
  }
}

module.exports = {
  create,
  list,
  getOne,
  update,
  remove,
};
