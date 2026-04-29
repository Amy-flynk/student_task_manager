import { useCallback, useEffect, useState } from "react";
import AssignmentForm from "../components/AssignmentForm.jsx";
import AssignmentList from "../components/AssignmentList.jsx";
import {
  createAssignment,
  deleteAssignment,
  getAssignments,
  updateAssignment,
} from "../services/assignmentService.js";
import { getCategories } from "../services/categoryService.js";
import { getCourses } from "../services/courseService.js";

const EMPTY_FILTERS = {
  status: "",
  priority: "",
  course_id: "",
  category_id: "",
};

function buildApiFilters(f) {
  const out = {};
  if (f.status) out.status = f.status;
  if (f.priority) out.priority = f.priority;
  if (f.course_id) out.course_id = f.course_id;
  if (f.category_id) out.category_id = f.category_id;
  return out;
}

export default function AssignmentsPage() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS });
  const [metaLoading, setMetaLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [formBusy, setFormBusy] = useState(false);
  const [listBusyId, setListBusyId] = useState(null);
  const [submitError, setSubmitError] = useState("");

  const loadMeta = useCallback(async () => {
    setMetaError("");
    try {
      const [c, cat] = await Promise.all([getCourses(), getCategories()]);
      setCourses(Array.isArray(c) ? c : []);
      setCategories(Array.isArray(cat) ? cat : []);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not load courses or categories.";
      setMetaError(msg);
      setCourses([]);
      setCategories([]);
    }
  }, []);

  const loadAssignments = useCallback(async () => {
    setListLoading(true);
    try {
      const data = await getAssignments(buildApiFilters(filters));
      setAssignments(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not load assignments.";
      window.alert(msg);
      setAssignments([]);
    } finally {
      setListLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setMetaLoading(true);
      await loadMeta();
      if (!cancelled) setMetaLoading(false);
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [loadMeta]);

  useEffect(() => {
    if (metaLoading) return;
    loadAssignments();
  }, [metaLoading, loadAssignments]);

  async function handleFormSubmit(payload) {
    setSubmitError("");
    setFormBusy(true);
    try {
      if (editingAssignment) {
        await updateAssignment(editingAssignment.assignment_id, payload);
      } else {
        await createAssignment(payload);
      }
      await loadAssignments();
      setEditingAssignment(null);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Save failed. Please try again.";
      setSubmitError(msg);
    } finally {
      setFormBusy(false);
    }
  }

  async function handleDelete(row) {
    setListBusyId(row.assignment_id);
    try {
      await deleteAssignment(row.assignment_id);
      await loadAssignments();
      if (editingAssignment?.assignment_id === row.assignment_id) {
        setEditingAssignment(null);
      }
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Delete failed. Please try again.";
      window.alert(msg);
    } finally {
      setListBusyId(null);
    }
  }

  function clearFilters() {
    setFilters({ ...EMPTY_FILTERS });
  }

  if (metaLoading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
          Loading assignments…
        </div>
      </main>
    );
  }

  if (metaError) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 shadow-sm"
          role="alert"
        >
          <p className="font-medium">Unable to load data</p>
          <p className="mt-1 text-sm">{metaError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Assignments
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create and track tasks across your courses.
        </p>
      </header>

      <section
        className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        aria-label="Filters"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label
                htmlFor="filter_status"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Status
              </label>
              <select
                id="filter_status"
                value={filters.status}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, status: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="">All</option>
                <option value="not_started">Not started</option>
                <option value="in_progress">In progress</option>
                <option value="completed">Completed</option>
                <option value="late">Late</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="filter_priority"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Priority
              </label>
              <select
                id="filter_priority"
                value={filters.priority}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, priority: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="">All</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="filter_course"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Course
              </label>
              <select
                id="filter_course"
                value={filters.course_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, course_id: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="">All</option>
                {courses.map((c) => (
                  <option key={c.course_id} value={String(c.course_id)}>
                    {c.course_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="filter_category"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Category
              </label>
              <select
                id="filter_category"
                value={filters.category_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, category_id: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="">All</option>
                {categories.map((cat) => (
                  <option key={cat.category_id} value={String(cat.category_id)}>
                    {cat.category_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
          >
            Clear filters
          </button>
        </div>
      </section>

      <div className="space-y-8">
        <AssignmentForm
          courses={courses}
          categories={categories}
          editingAssignment={editingAssignment}
          onSubmit={handleFormSubmit}
          onCancelEdit={() => {
            setEditingAssignment(null);
            setSubmitError("");
          }}
          disabled={formBusy}
          serverError={submitError}
        />

        <section aria-labelledby="assignment-list-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="assignment-list-heading"
              className="text-sm font-semibold uppercase tracking-wide text-slate-500"
            >
              Your assignments
            </h2>
            {listLoading ? (
              <span className="text-xs text-slate-500">Updating list…</span>
            ) : null}
          </div>
          <AssignmentList
            assignments={assignments}
            onEdit={(row) => {
              setSubmitError("");
              setEditingAssignment(row);
            }}
            onDelete={handleDelete}
            busyId={listBusyId}
          />
        </section>
      </div>
    </main>
  );
}
