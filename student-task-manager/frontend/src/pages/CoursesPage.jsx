import { useCallback, useEffect, useState } from "react";
import CourseForm from "../components/CourseForm.jsx";
import CourseList from "../components/CourseList.jsx";
import {
  createCourse,
  deleteCourse,
  getCourses,
  updateCourse,
} from "../services/courseService.js";

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editingCourse, setEditingCourse] = useState(null);
  const [formBusy, setFormBusy] = useState(false);
  const [listBusyId, setListBusyId] = useState(null);
  const [submitError, setSubmitError] = useState("");

  const loadCourses = useCallback(async () => {
    setLoadError("");
    try {
      const data = await getCourses();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not load courses.";
      setLoadError(msg);
      setCourses([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoading(true);
      await loadCourses();
      if (!cancelled) {
        setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [loadCourses]);

  async function handleFormSubmit(payload) {
    setSubmitError("");
    setFormBusy(true);
    try {
      if (editingCourse) {
        await updateCourse(editingCourse.course_id, payload);
      } else {
        await createCourse(payload);
      }
      await loadCourses();
      setEditingCourse(null);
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

  async function handleDelete(course) {
    setListBusyId(course.course_id);
    try {
      await deleteCourse(course.course_id);
      await loadCourses();
      if (editingCourse?.course_id === course.course_id) {
        setEditingCourse(null);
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

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
          Loading courses…
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 shadow-sm"
          role="alert"
        >
          <p className="font-medium">Unable to load courses</p>
          <p className="mt-1 text-sm">{loadError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Courses
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your courses. Each course can hold assignments.
        </p>
      </header>

      <div className="space-y-8">
        <CourseForm
          editingCourse={editingCourse}
          onSubmit={handleFormSubmit}
          onCancelEdit={() => {
            setEditingCourse(null);
            setSubmitError("");
          }}
          disabled={formBusy}
          serverError={submitError}
        />

        <section aria-labelledby="course-list-heading">
          <h2
            id="course-list-heading"
            className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500"
          >
            Your courses
          </h2>
          <CourseList
            courses={courses}
            onEdit={(c) => {
              setSubmitError("");
              setEditingCourse(c);
            }}
            onDelete={handleDelete}
            busyId={listBusyId}
          />
        </section>
      </div>
    </main>
  );
}
