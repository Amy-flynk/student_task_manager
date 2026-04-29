# Student Task Manager System

A full-stack web application for students to manage **courses**, **assignments** (with status, priority, due dates, and descriptions), **global categories**, and **per-assignment notes**. The project is structured for a **database course**: the PostgreSQL schema, relationships, SQL migration, aggregate dashboard queries, and request/data flow are easy to explain in a report or demo.

## Tech stack

| Layer | Technology |
| ----- | ---------- |
| Frontend | React 18, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express |
| Database | Neon (PostgreSQL) |
| DB client | `pg` (connection pool) |
| Auth | bcrypt (password hashing), JWT (Bearer tokens) |
| Config | dotenv |

## Repository layout

```
student-task-manager/
  README.md
  backend/                 # Express REST API
    server.js
    db.js
    sql/001_init.sql       # Schema + category seed
    scripts/runMigration.js
    routes/, controllers/, middleware/
  frontend/                # React SPA (Vite)
    src/
      pages/, components/, services/
```

## Environment variables

### Backend (`backend/.env`)

Copy from `backend/.env.example`.

| Variable | Description |
| -------- | ----------- |
| `PORT` | API port (default `5000`) |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWTs (required for auth) |
| `CLIENT_URL` | Allowed CORS origin (e.g. `http://localhost:3000`) |

### Frontend (`frontend/.env`)

Copy from `frontend/.env.example`.

| Variable | Description |
| -------- | ----------- |
| `REACT_APP_API_URL` | API base URL (e.g. `http://localhost:5000/api`). Vite exposes this as `import.meta.env.REACT_APP_API_URL` (see `frontend/vite.config.js` `envPrefix`). |

## How to run the backend

From the `backend` directory:

```bash
npm install
cp .env.example .env   # then edit .env
npm run migrate        # first-time DB setup (empty database)
npm run dev            # nodemon — http://localhost:5000
```

Production-style start: `npm start` (runs `node server.js`).

## How to run the frontend

From the `frontend` directory:

```bash
npm install
cp .env.example .env   # set REACT_APP_API_URL if needed
npm run dev            # Vite dev server — http://localhost:3000
```

Production build:

```bash
npm run build
npm run preview        # optional: serve dist/
```

## How to run the database migration

1. Create a Neon project and copy the connection string into `backend/.env` as `DATABASE_URL`.
2. From **`backend`**:

```bash
npm run migrate
```

This runs `backend/scripts/runMigration.js`, which executes `backend/sql/001_init.sql` in a **transaction**.

**Note:** The script targets an **empty** database. Re-running the full file after tables exist will fail on `CREATE TABLE`. Category rows use `INSERT … ON CONFLICT DO NOTHING` only when that statement runs successfully.

## Database design

PostgreSQL enforces multi-tenant **logical** isolation: user-owned rows carry `user_id` where needed; shared reference data lives in `categories`.

- **`users`** — Stores accounts: display name, unique email (lowercased in the API), bcrypt `password_hash`, and `created_at`.
- **`courses`** — **Belongs to a user** (`user_id` → `users`, `ON DELETE CASCADE`). Course name is **unique per user**. Optional instructor. Deleting a user removes their courses.
- **`categories`** — **Shared lookup data** for the whole app (not per user). Seeded names: Homework, Quiz, Exam, Project, Reading, Lab, Other. Assignments reference `category_id`.
- **`assignments`** — **Belongs to a user**, a **course**, and a **category**. Holds title, optional description, `due_date`, `priority` and `status` with **`CHECK`** constraints (no separate lookup tables for status/priority). `user_id` supports efficient per-user queries in a shared Neon database.
- **`assignment_notes`** — **Belongs to an assignment** (`assignment_id` → `assignments`, `ON DELETE CASCADE`). Stores `note_text` and `created_at`. There is no `user_id` on notes; access is enforced through the parent assignment in the API.

**Design choices (confirmed):**

- Categories are global; status/priority are constrained columns on `assignments`, not lookup tables.
- The DB does **not** include a constraint that `assignments.user_id` equals the owning `courses.user_id` for the linked course; the **API** verifies course ownership before create/update of assignments.

## Relationships (ERD summary)

```
users (1) ──< (many) courses
users (1) ──< (many) assignments
courses (1) ──< (many) assignments
categories (1) ──< (many) assignments
assignments (1) ──< (many) assignment_notes
```

## Database tables (column overview)

| Table | Key columns |
| ----- | ----------- |
| `users` | `user_id` PK, `name`, `email` UNIQUE, `password_hash`, `created_at` |
| `courses` | `course_id` PK, `user_id` FK, `course_name`, `instructor`, UNIQUE(`user_id`,`course_name`) |
| `categories` | `category_id` PK, `category_name` UNIQUE |
| `assignments` | `assignment_id` PK, `user_id` FK, `course_id` FK, `category_id` FK, `title`, `description`, `due_date`, `priority`, `status` (CHECK), timestamps |
| `assignment_notes` | `note_id` PK, `assignment_id` FK, `note_text`, `created_at` |

Indexes include `courses(user_id)`, `assignments(user_id, course_id, category_id, due_date, status)`, and `assignment_notes(assignment_id)`. See `backend/sql/001_init.sql` for the full DDL.

## API and CRUD features

All authenticated routes expect `Authorization: Bearer <JWT>` except `/api/auth/register` and `/api/auth/login`.

| Area | Endpoints |
| ---- | --------- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Courses** | Full CRUD under `/api/courses` (scoped by JWT user) |
| **Categories** | Read-only `GET /api/categories` (global list) |
| **Assignments** | Full CRUD under `/api/assignments`; optional filters: `status`, `priority`, `course_id`, `category_id` |
| **Notes** | Nested CRUD: `/api/assignments/:assignmentId/notes` and `.../notes/:noteId` |
| **Dashboard** | `GET /api/dashboard/summary` — aggregates (totals by status, overdue, per-course counts, next 5 upcoming) |

**Ownership enforcement (API):**

- **Courses:** `user_id` on all reads/writes.
- **Assignments:** `user_id` on all queries; **course** must belong to the same user before insert/update; **category** must exist.
- **Notes:** Every operation checks the parent **assignment** exists for `assignment_id` **and** `user_id` from the JWT.

## Frontend features

| Page | Behavior |
| ---- | -------- |
| **Login / Register** | JWT stored in `localStorage` (`authToken`); Axios attaches `Authorization` |
| **Dashboard** | Fetches `/api/dashboard/summary`; shows totals, by-course stats, upcoming assignments |
| **Courses** | List, create, edit, delete courses; duplicate name per user surfaces API error |
| **Assignments** | Filtered list, full form CRUD; **Notes** panel expands per row (one at a time) |

## Data flow example: creating an assignment

1. User fills the **Assignments** form in React (course, category, title, due date, priority, status).
2. Frontend **`POST /api/assignments`** with JSON body and Bearer token.
3. **Express** `authMiddleware` decodes JWT → `req.user.user_id`.
4. Controller **validates** fields (including allowed `priority` / `status` values).
5. **Verifies** the **course** row exists with `WHERE course_id = ? AND user_id = req.user.user_id` (otherwise `400 Invalid course_id`).
6. **Verifies** the **category** exists (otherwise `400 Invalid category_id`).
7. **`INSERT`** into `assignments` with `user_id` from the token (not from the client).
8. Subsequent **`GET /api/dashboard/summary`** (or filtered assignment list) reflects the new row in **aggregates** and listings because queries are scoped to `user_id` and reads from the same tables.

## Demo flow (screenshots / live walkthrough)

1. **Environment:** Start Neon-backed API (`npm run migrate` once, then `npm run dev` in `backend`); start UI (`npm run dev` in `frontend`); confirm `GET /api/health`.
2. **Register** a user → lands on **Dashboard** (may show zeros / empty sections).
3. **Courses:** Add one or two courses (show uniqueness if you try a duplicate name).
4. **Assignments:** Create assignments with different statuses/priorities and due dates; use **filters**; open **Notes** on one assignment, add/edit/delete a note.
5. **Dashboard:** Refresh or navigate back to show **totals**, **by course**, and **upcoming** reflecting the data.
6. **Logout / Login** to show auth persistence or a second account (separate user data in the same DB).

## Testing performed (Phase 10)

| Check | Result |
| ----- | ------ |
| Frontend `npm run build` | Passed |
| `GET /api/health` (port 5000) | Returns `{"status":"ok","service":"student-task-manager-api"}` when API is running |
| Full auth / CRUD / dashboard | Requires valid `DATABASE_URL`, migrated schema, and manual or scripted calls (e.g. Thunder Client / curl) — run locally after configuring `.env` |

Automated integration tests are not included in this repo; use the demo flow above for end-to-end verification.

## Implementation history (high level)

- **Phase 1–2:** Project skeleton, Express health check, `pg` pool, `001_init.sql`, migration runner.
- **Phase 3–8:** Auth API, courses/categories/assignments/notes CRUD API, dashboard aggregates.
- **Phase 9:** React UI — auth, dashboard, courses, assignments, notes panel.
- **Phase 10:** Documentation pass and smoke checks documented above.

## Remaining concerns

- JWT expiry / 401 handling on the frontend is minimal (errors surface in UI; optional redirect to login can be added).
- `001_init.sql` is not idempotent for full re-runs on a non-empty database.
- Server and DB timezones affect `CURRENT_DATE` in dashboard SQL vs. browser date inputs — keep assignments as plain `DATE` values for consistency.
