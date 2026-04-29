const { pool } = require("../db");

const MAX_NOTE_TEXT = 1000;

function parsePositiveIntParam(value, label) {
  const n = Number.parseInt(value, 10);
  if (!Number.isInteger(n) || n < 1) {
    return { error: `Invalid ${label}` };
  }
  return { value: n };
}

function validateNoteText(body, res) {
  const { note_text } = body;
  if (note_text === undefined || note_text === null) {
    res.status(400).json({ error: "note_text is required" });
    return null;
  }
  if (typeof note_text !== "string") {
    res.status(400).json({ error: "note_text must be a string" });
    return null;
  }
  const t = note_text.trim();
  if (t.length === 0) {
    res.status(400).json({ error: "note_text is required" });
    return null;
  }
  if (t.length > MAX_NOTE_TEXT) {
    res.status(400).json({
      error: `note_text must be at most ${MAX_NOTE_TEXT} characters`,
    });
    return null;
  }
  return t;
}

async function assertAssignmentOwned(assignmentId, userId, res) {
  const r = await pool.query(
    `SELECT assignment_id
     FROM assignments
     WHERE assignment_id = $1
       AND user_id = $2`,
    [assignmentId, userId]
  );
  if (r.rows.length === 0) {
    res.status(404).json({ error: "Not found" });
    return false;
  }
  return true;
}

async function create(req, res) {
  try {
    const parsed = parsePositiveIntParam(req.params.assignmentId, "assignment id");
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const assignmentId = parsed.value;
    const userId = req.user.user_id;

    if (!(await assertAssignmentOwned(assignmentId, userId, res))) return;

    const text = validateNoteText(req.body, res);
    if (text === null) return;

    const result = await pool.query(
      `INSERT INTO assignment_notes (assignment_id, note_text)
       VALUES ($1, $2)
       RETURNING note_id, assignment_id, note_text, created_at`,
      [assignmentId, text]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to create note" });
  }
}

async function list(req, res) {
  try {
    const parsed = parsePositiveIntParam(req.params.assignmentId, "assignment id");
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }
    const assignmentId = parsed.value;
    const userId = req.user.user_id;

    if (!(await assertAssignmentOwned(assignmentId, userId, res))) return;

    const result = await pool.query(
      `SELECT note_id, assignment_id, note_text, created_at
       FROM assignment_notes
       WHERE assignment_id = $1
       ORDER BY created_at DESC`,
      [assignmentId]
    );

    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to list notes" });
  }
}

async function update(req, res) {
  try {
    const a = parsePositiveIntParam(req.params.assignmentId, "assignment id");
    if (a.error) {
      return res.status(400).json({ error: a.error });
    }
    const n = parsePositiveIntParam(req.params.noteId, "note id");
    if (n.error) {
      return res.status(400).json({ error: n.error });
    }
    const assignmentId = a.value;
    const noteId = n.value;
    const userId = req.user.user_id;

    if (!(await assertAssignmentOwned(assignmentId, userId, res))) return;

    const text = validateNoteText(req.body, res);
    if (text === null) return;

    const result = await pool.query(
      `UPDATE assignment_notes
       SET note_text = $1
       WHERE note_id = $2
         AND assignment_id = $3
       RETURNING note_id, assignment_id, note_text, created_at`,
      [text, noteId, assignmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to update note" });
  }
}

async function remove(req, res) {
  try {
    const a = parsePositiveIntParam(req.params.assignmentId, "assignment id");
    if (a.error) {
      return res.status(400).json({ error: a.error });
    }
    const n = parsePositiveIntParam(req.params.noteId, "note id");
    if (n.error) {
      return res.status(400).json({ error: n.error });
    }
    const assignmentId = a.value;
    const noteId = n.value;
    const userId = req.user.user_id;

    if (!(await assertAssignmentOwned(assignmentId, userId, res))) return;

    const result = await pool.query(
      `DELETE FROM assignment_notes
       WHERE note_id = $1
         AND assignment_id = $2
       RETURNING note_id`,
      [noteId, assignmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to delete note" });
  }
}

module.exports = {
  create,
  list,
  update,
  remove,
};
