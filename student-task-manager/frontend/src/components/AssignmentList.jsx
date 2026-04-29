import { Fragment, useState } from "react";
import AssignmentNotes from "./AssignmentNotes.jsx";

const PRIORITY_LABELS = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const STATUS_LABELS = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  late: "Late",
};

function formatDue(value) {
  if (value == null) return "—";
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

const NOTES_BTN =
  "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:opacity-50";

export default function AssignmentList({
  assignments,
  onEdit,
  onDelete,
  busyId = null,
}) {
  const [expandedAssignmentId, setExpandedAssignmentId] = useState(null);

  function toggleNotes(assignmentId) {
    setExpandedAssignmentId((prev) =>
      prev === assignmentId ? null : assignmentId
    );
  }

  function handleDelete(row) {
    const msg = `Delete “${row.title}”? Related notes will also be removed.`;
    if (!window.confirm(msg)) return;
    if (expandedAssignmentId === row.assignment_id) {
      setExpandedAssignmentId(null);
    }
    onDelete(row);
  }

  const empty = (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
      No assignments match the current filters. Try clearing filters or add an
      assignment above.
    </div>
  );

  if (!assignments.length) {
    return empty;
  }

  return (
    <>
      <div className="space-y-4 lg:hidden">
        {assignments.map((row) => {
          const notesOpen = expandedAssignmentId === row.assignment_id;
          return (
            <article
              key={row.assignment_id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <h3 className="font-semibold text-slate-900">{row.title}</h3>
              <dl className="mt-3 space-y-1 text-sm text-slate-600">
                <div>
                  <span className="font-medium text-slate-500">Course </span>
                  {row.course_name}
                </div>
                <div>
                  <span className="font-medium text-slate-500">Category </span>
                  {row.category_name}
                </div>
                <div>
                  <span className="font-medium text-slate-500">Due </span>
                  <span className="tabular-nums">{formatDue(row.due_date)}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Priority </span>
                  {PRIORITY_LABELS[row.priority] ?? row.priority}
                </div>
                <div>
                  <span className="font-medium text-slate-500">Status </span>
                  {STATUS_LABELS[row.status] ?? row.status}
                </div>
                {row.description ? (
                  <div className="pt-1 text-slate-700">
                    <span className="font-medium text-slate-500">
                      Description{" "}
                    </span>
                    {row.description}
                  </div>
                ) : null}
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === row.assignment_id}
                  onClick={() => onEdit(row)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:opacity-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === row.assignment_id}
                  onClick={() => handleDelete(row)}
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 shadow-sm hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50"
                >
                  Delete
                </button>
                <button
                  type="button"
                  disabled={busyId === row.assignment_id}
                  onClick={() => toggleNotes(row.assignment_id)}
                  className={NOTES_BTN}
                >
                  {notesOpen ? "Hide notes" : "Notes"}
                </button>
              </div>
              {notesOpen ? (
                <div className="mt-4 border-t border-slate-200 pt-4">
                  <AssignmentNotes assignmentId={row.assignment_id} />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Title
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Course
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Category
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Due
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Priority
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Status
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 sm:px-6">
                  Description
                </th>
                <th className="px-4 py-3 text-right font-semibold text-slate-700 sm:px-6">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((row) => {
                const notesOpen = expandedAssignmentId === row.assignment_id;
                return (
                  <Fragment key={row.assignment_id}>
                    <tr className="hover:bg-slate-50/80">
                      <td className="max-w-[12rem] px-4 py-3 font-medium text-slate-900 sm:px-6">
                        {row.title}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 sm:px-6">
                        {row.course_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 sm:px-6">
                        {row.category_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-700 sm:px-6">
                        {formatDue(row.due_date)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 sm:px-6">
                        {PRIORITY_LABELS[row.priority] ?? row.priority}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700 sm:px-6">
                        {STATUS_LABELS[row.status] ?? row.status}
                      </td>
                      <td
                        className="max-w-xs truncate px-4 py-3 text-slate-600 sm:px-6"
                        title={row.description ?? ""}
                      >
                        {row.description ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right sm:px-6">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={busyId === row.assignment_id}
                            onClick={() => onEdit(row)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === row.assignment_id}
                            onClick={() => handleDelete(row)}
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 shadow-sm hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            disabled={busyId === row.assignment_id}
                            onClick={() => toggleNotes(row.assignment_id)}
                            className={NOTES_BTN}
                          >
                            {notesOpen ? "Hide" : "Notes"}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {notesOpen ? (
                      <tr className="bg-slate-50">
                        <td colSpan={8} className="px-4 py-4 sm:px-6">
                          <AssignmentNotes assignmentId={row.assignment_id} />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
