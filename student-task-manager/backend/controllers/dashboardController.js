const { pool } = require("../db");

function toNumber(value) {
  return typeof value === "string" ? Number(value) : Number(value);
}

function formatDueDate(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value);
}

async function summary(req, res) {
  try {
    const userId = req.user.user_id;

    const totalsSql = `
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
        COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
        COUNT(*) FILTER (WHERE status = 'not_started')::int AS not_started,
        COUNT(*) FILTER (WHERE status = 'late')::int AS late,
        COUNT(*) FILTER (
          WHERE due_date < CURRENT_DATE
            AND status != 'completed'
        )::int AS overdue
      FROM assignments
      WHERE user_id = $1
    `;

    const byCourseSql = `
      SELECT
        c.course_id,
        c.course_name,
        COUNT(a.assignment_id)::int AS assignment_count,
        COUNT(a.assignment_id) FILTER (WHERE a.status = 'completed')::int AS completed_count
      FROM courses c
      LEFT JOIN assignments a
        ON a.course_id = c.course_id
       AND a.user_id = $1
      WHERE c.user_id = $1
      GROUP BY c.course_id, c.course_name
      ORDER BY c.course_name ASC
    `;

    const upcomingSql = `
      SELECT
        a.assignment_id,
        a.title,
        a.due_date,
        a.priority,
        a.status,
        c.course_name,
        cat.category_name
      FROM assignments a
      INNER JOIN courses c ON c.course_id = a.course_id
      INNER JOIN categories cat ON cat.category_id = a.category_id
      WHERE a.user_id = $1
        AND a.status != 'completed'
        AND a.due_date >= CURRENT_DATE
      ORDER BY a.due_date ASC
      LIMIT 5
    `;

    const [totalsResult, byCourseResult, upcomingResult] = await Promise.all([
      pool.query(totalsSql, [userId]),
      pool.query(byCourseSql, [userId]),
      pool.query(upcomingSql, [userId]),
    ]);

    const t = totalsResult.rows[0] || {};
    const totals = {
      total: toNumber(t.total ?? 0),
      completed: toNumber(t.completed ?? 0),
      in_progress: toNumber(t.in_progress ?? 0),
      not_started: toNumber(t.not_started ?? 0),
      late: toNumber(t.late ?? 0),
      overdue: toNumber(t.overdue ?? 0),
    };

    const by_course = byCourseResult.rows.map((row) => ({
      course_id: row.course_id,
      course_name: row.course_name,
      assignment_count: toNumber(row.assignment_count ?? 0),
      completed_count: toNumber(row.completed_count ?? 0),
    }));

    const upcoming = upcomingResult.rows.map((row) => ({
      assignment_id: row.assignment_id,
      title: row.title,
      due_date: formatDueDate(row.due_date),
      priority: row.priority,
      status: row.status,
      course_name: row.course_name,
      category_name: row.category_name,
    }));

    return res.json({ totals, by_course, upcoming });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load dashboard summary" });
  }
}

module.exports = {
  summary,
};
