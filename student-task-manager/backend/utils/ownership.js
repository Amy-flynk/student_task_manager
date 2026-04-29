const { pool } = require("../db");

/**
 * Thrown when a resource is missing or not owned by the requesting user.
 * Use HTTP 404 in routes so existence of other users' IDs is not leaked.
 */
class OwnershipError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "OwnershipError";
    this.statusCode = 404;
  }
}

/**
 * @param {import('pg').Pool | import('pg').PoolClient} executor
 */
async function courseOwnedByUser(courseId, userId, executor = pool) {
  const { rows } = await executor.query(
    `SELECT 1 FROM courses WHERE course_id = $1 AND user_id = $2`,
    [courseId, userId]
  );
  return rows.length > 0;
}

/**
 * @param {import('pg').Pool | import('pg').PoolClient} executor
 */
async function assignmentOwnedByUser(assignmentId, userId, executor = pool) {
  const { rows } = await executor.query(
    `SELECT 1 FROM assignments WHERE assignment_id = $1 AND user_id = $2`,
    [assignmentId, userId]
  );
  return rows.length > 0;
}

/**
 * Ensures the course exists and belongs to `userId`.
 * Call before creating an assignment or changing `course_id` so `assignments.user_id`
 * and the linked course stay consistent.
 *
 * @param {import('pg').Pool | import('pg').PoolClient} [executor]
 */
async function assertCourseOwnedByUser(courseId, userId, executor = pool) {
  const ok = await courseOwnedByUser(courseId, userId, executor);
  if (!ok) {
    throw new OwnershipError();
  }
}

/**
 * Ensures the assignment exists and belongs to `userId`.
 * Call before read/update/delete on assignments or nested resources (e.g. notes).
 *
 * @param {import('pg').Pool | import('pg').PoolClient} [executor]
 */
async function assertAssignmentOwnedByUser(assignmentId, userId, executor = pool) {
  const ok = await assignmentOwnedByUser(assignmentId, userId, executor);
  if (!ok) {
    throw new OwnershipError();
  }
}

module.exports = {
  OwnershipError,
  courseOwnedByUser,
  assignmentOwnedByUser,
  assertCourseOwnedByUser,
  assertAssignmentOwnedByUser,
};
