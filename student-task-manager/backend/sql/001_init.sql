-- Student Task Manager — initial schema (Neon PostgreSQL)
-- Categories are global; status/priority enforced with CHECK constraints.

CREATE TABLE users (
  user_id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE courses (
  course_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
  course_name VARCHAR(150) NOT NULL,
  instructor VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, course_name)
);

CREATE TABLE categories (
  category_id SERIAL PRIMARY KEY,
  category_name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE assignments (
  assignment_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
  course_id INTEGER NOT NULL REFERENCES courses (course_id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories (category_id),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  due_date DATE NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  status VARCHAR(20) NOT NULL DEFAULT 'not_started',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT assignments_priority_check CHECK (
    priority IN ('low', 'medium', 'high')
  ),
  CONSTRAINT assignments_status_check CHECK (
    status IN ('not_started', 'in_progress', 'completed', 'late')
  )
);

CREATE TABLE assignment_notes (
  note_id SERIAL PRIMARY KEY,
  assignment_id INTEGER NOT NULL REFERENCES assignments (assignment_id) ON DELETE CASCADE,
  note_text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_courses_user_id ON courses (user_id);
CREATE INDEX idx_assignments_user_id ON assignments (user_id);
CREATE INDEX idx_assignments_course_id ON assignments (course_id);
CREATE INDEX idx_assignments_category_id ON assignments (category_id);
CREATE INDEX idx_assignments_due_date ON assignments (due_date);
CREATE INDEX idx_assignments_status ON assignments (status);
CREATE INDEX idx_assignment_notes_assignment_id ON assignment_notes (assignment_id);

INSERT INTO categories (category_name)
VALUES
  ('Homework'),
  ('Quiz'),
  ('Exam'),
  ('Project'),
  ('Reading'),
  ('Lab'),
  ('Other')
ON CONFLICT (category_name) DO NOTHING;
