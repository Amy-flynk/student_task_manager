export default function CourseList({
  courses,
  onEdit,
  onDelete,
  busyId = null,
}) {
  function handleDelete(course) {
    const msg = `Delete “${course.course_name}”? All assignments in this course will be removed.`;
    if (!window.confirm(msg)) return;
    onDelete(course);
  }

  if (!courses.length) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
        No courses yet. Add one using the form above.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 font-semibold text-slate-700 sm:px-6"
              >
                Course
              </th>
              <th
                scope="col"
                className="px-4 py-3 font-semibold text-slate-700 sm:px-6"
              >
                Instructor
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right font-semibold text-slate-700 sm:px-6"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courses.map((course) => (
              <tr key={course.course_id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3 font-medium text-slate-900 sm:px-6">
                  {course.course_name}
                </td>
                <td className="px-4 py-3 text-slate-700 sm:px-6">
                  {course.instructor ?? "—"}
                </td>
                <td className="px-4 py-3 text-right sm:px-6">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={busyId === course.course_id}
                      onClick={() => onEdit(course)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === course.course_id}
                      onClick={() => handleDelete(course)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 shadow-sm hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
