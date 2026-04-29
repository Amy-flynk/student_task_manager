import { useEffect, useState } from "react";

const MAX_TITLE = 200;

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const STATUSES = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "late", label: "Late" },
];

function formatDueInput(value) {
  if (value == null) return "";
  if (typeof value === "string") {
    return value.length >= 10 ? value.slice(0, 10) : value;
  }
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value);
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

export default function AssignmentForm({
  courses = [],
  categories = [],
  editingAssignment,
  onSubmit,
  onCancelEdit,
  disabled = false,
  serverError = "",
}) {
  const [courseId, setCourseId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("medium");
  const [status, setStatus] = useState("not_started");
  const [clientError, setClientError] = useState("");

  const isEdit = Boolean(editingAssignment);

  useEffect(() => {
    if (editingAssignment) {
      setCourseId(String(editingAssignment.course_id ?? ""));
      setCategoryId(String(editingAssignment.category_id ?? ""));
      setTitle(editingAssignment.title ?? "");
      setDescription(
        editingAssignment.description == null
          ? ""
          : String(editingAssignment.description)
      );
      setDueDate(formatDueInput(editingAssignment.due_date));
      setPriority(editingAssignment.priority ?? "medium");
      setStatus(editingAssignment.status ?? "not_started");
    } else {
      setCourseId("");
      setCategoryId("");
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("medium");
      setStatus("not_started");
    }
    setClientError("");
  }, [editingAssignment]);

  function validate() {
    if (!courseId) {
      setClientError("Course is required.");
      return null;
    }
    if (!categoryId) {
      setClientError("Category is required.");
      return null;
    }
    const t = title.trim();
    if (!t) {
      setClientError("Title is required.");
      return null;
    }
    if (t.length > MAX_TITLE) {
      setClientError(`Title must be at most ${MAX_TITLE} characters.`);
      return null;
    }
    if (!dueDate) {
      setClientError("Due date is required.");
      return null;
    }
    if (!isValidISODate(dueDate)) {
      setClientError("Due date must be a valid calendar date.");
      return null;
    }
    if (!priority) {
      setClientError("Priority is required.");
      return null;
    }
    if (!status) {
      setClientError("Status is required.");
      return null;
    }

    const desc = description.trim();
    setClientError("");
    return {
      course_id: Number.parseInt(courseId, 10),
      category_id: Number.parseInt(categoryId, 10),
      title: t,
      description: desc.length === 0 ? null : desc,
      due_date: dueDate,
      priority,
      status,
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onSubmit(payload);
  }

  const err = clientError || serverError;
  const noCourses = !courses.length;
  const noCategories = !categories.length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">
        {isEdit ? "Edit assignment" : "Add assignment"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {isEdit
          ? "Update details and save."
          : "Link an assignment to a course and category."}
      </p>

      {noCourses || noCategories ? (
        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {noCourses && noCategories
            ? "Add at least one course and load categories before creating assignments."
            : noCourses
              ? "Add a course before creating assignments."
              : "Categories could not be loaded. Refresh the page or try again."}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {err ? (
          <div
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {err}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="assignment_course"
              className="block text-sm font-medium text-slate-700"
            >
              Course <span className="text-red-600">*</span>
            </label>
            <select
              id="assignment_course"
              name="course_id"
              required
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              disabled={disabled || noCourses}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            >
              <option value="">Select a course</option>
              {courses.map((c) => (
                <option key={c.course_id} value={String(c.course_id)}>
                  {c.course_name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="assignment_category"
              className="block text-sm font-medium text-slate-700"
            >
              Category <span className="text-red-600">*</span>
            </label>
            <select
              id="assignment_category"
              name="category_id"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={disabled || noCategories}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat.category_id} value={String(cat.category_id)}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="assignment_title"
              className="block text-sm font-medium text-slate-700"
            >
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="assignment_title"
              name="title"
              type="text"
              required
              maxLength={MAX_TITLE}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="assignment_description"
              className="block text-sm font-medium text-slate-700"
            >
              Description{" "}
              <span className="text-slate-400">(optional)</span>
            </label>
            <textarea
              id="assignment_description"
              name="description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label
              htmlFor="assignment_due"
              className="block text-sm font-medium text-slate-700"
            >
              Due date <span className="text-red-600">*</span>
            </label>
            <input
              id="assignment_due"
              name="due_date"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            />
          </div>

          <div>
            <label
              htmlFor="assignment_priority"
              className="block text-sm font-medium text-slate-700"
            >
              Priority <span className="text-red-600">*</span>
            </label>
            <select
              id="assignment_priority"
              name="priority"
              required
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="assignment_status"
              className="block text-sm font-medium text-slate-700"
            >
              Status <span className="text-red-600">*</span>
            </label>
            <select
              id="assignment_status"
              name="status"
              required
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={disabled}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {isEdit ? (
            <>
              <button
                type="submit"
                disabled={disabled || noCourses || noCategories}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-60"
              >
                Update Assignment
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={onCancelEdit}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:opacity-60"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="submit"
              disabled={disabled || noCourses || noCategories}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-60"
            >
              Add Assignment
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
