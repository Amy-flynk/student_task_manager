import { useEffect, useState } from "react";

const MAX_NAME = 150;
const MAX_INSTRUCTOR = 150;

export default function CourseForm({
  editingCourse,
  onSubmit,
  onCancelEdit,
  disabled = false,
  serverError = "",
}) {
  const [courseName, setCourseName] = useState("");
  const [instructor, setInstructor] = useState("");
  const [clientError, setClientError] = useState("");

  const isEdit = Boolean(editingCourse);

  useEffect(() => {
    if (editingCourse) {
      setCourseName(editingCourse.course_name ?? "");
      setInstructor(
        editingCourse.instructor === null || editingCourse.instructor === undefined
          ? ""
          : String(editingCourse.instructor)
      );
    } else {
      setCourseName("");
      setInstructor("");
    }
    setClientError("");
  }, [editingCourse]);

  function validate() {
    const name = courseName.trim();
    if (!name) {
      setClientError("Course name is required.");
      return null;
    }
    if (name.length > MAX_NAME) {
      setClientError(`Course name must be at most ${MAX_NAME} characters.`);
      return null;
    }
    const ins = instructor.trim();
    if (ins.length > MAX_INSTRUCTOR) {
      setClientError(`Instructor must be at most ${MAX_INSTRUCTOR} characters.`);
      return null;
    }
    setClientError("");
    return {
      course_name: name,
      instructor: ins.length === 0 ? null : ins,
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const payload = validate();
    if (!payload) return;
    await onSubmit(payload);
  }

  const err = clientError || serverError;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">
        {isEdit ? "Edit course" : "Add course"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        {isEdit
          ? "Update the course name or instructor, then save."
          : "Create a course to organize your assignments."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {err ? (
          <div
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
            role="alert"
          >
            {err}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="course_name"
            className="block text-sm font-medium text-slate-700"
          >
            Course name <span className="text-red-600">*</span>
          </label>
          <input
            id="course_name"
            name="course_name"
            type="text"
            required
            maxLength={MAX_NAME}
            value={courseName}
            onChange={(e) => setCourseName(e.target.value)}
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="instructor"
            className="block text-sm font-medium text-slate-700"
          >
            Instructor <span className="text-slate-400">(optional)</span>
          </label>
          <input
            id="instructor"
            name="instructor"
            type="text"
            maxLength={MAX_INSTRUCTOR}
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            disabled={disabled}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {isEdit ? (
            <>
              <button
                type="submit"
                disabled={disabled}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-60"
              >
                Update Course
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
              disabled={disabled}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 disabled:opacity-60"
            >
              Add Course
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
