import { useEffect, useState } from "react";
import { getDashboardSummary } from "../services/dashboardService.js";

const STATUS_LABELS = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  late: "Late",
};

const PRIORITY_LABELS = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

function formatStatus(status) {
  return STATUS_LABELS[status] ?? status?.replace(/_/g, " ") ?? "—";
}

function formatPriority(priority) {
  return PRIORITY_LABELS[priority] ?? priority ?? "—";
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getDashboardSummary();
        if (!cancelled) {
          setSummary(data);
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err.response?.data?.error ||
            err.message ||
            "Could not load dashboard.";
          setError(msg);
          setSummary(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-600 shadow-sm">
          Loading dashboard…
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 shadow-sm"
          role="alert"
        >
          <p className="font-medium">Unable to load summary</p>
          <p className="mt-1 text-sm">{error}</p>
        </div>
      </main>
    );
  }

  const totals = summary?.totals ?? {};
  const byCourse = summary?.by_course ?? [];
  const upcoming = summary?.upcoming ?? [];

  const statItems = [
    { label: "Total", value: totals.total, emphasis: true },
    { label: "Completed", value: totals.completed },
    { label: "In progress", value: totals.in_progress },
    { label: "Not started", value: totals.not_started },
    { label: "Late", value: totals.late },
    { label: "Overdue", value: totals.overdue },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Overview of your assignments from aggregated course data.
        </p>
      </header>

      <section className="mb-10" aria-labelledby="totals-heading">
        <h2
          id="totals-heading"
          className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500"
        >
          Assignment totals
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statItems.map(({ label, value, emphasis }) => (
            <div
              key={label}
              className={`rounded-xl border bg-white p-5 shadow-sm ${
                emphasis
                  ? "border-slate-300 ring-1 ring-slate-200"
                  : "border-slate-200"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {label}
              </p>
              <p
                className={`mt-2 tabular-nums text-slate-900 ${
                  emphasis ? "text-3xl font-bold" : "text-2xl font-semibold"
                }`}
              >
                {value ?? 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-10" aria-labelledby="courses-heading">
        <h2
          id="courses-heading"
          className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500"
        >
          By course
        </h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {byCourse.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-600">
              No courses yet. Course data will appear here once you add courses
              and assignments.
            </p>
          ) : (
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
                      Assignments
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 font-semibold text-slate-700 sm:px-6"
                    >
                      Completed
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {byCourse.map((row) => (
                    <tr key={row.course_id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-medium text-slate-900 sm:px-6">
                        {row.course_name}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700 sm:px-6">
                        {row.assignment_count}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-700 sm:px-6">
                        {row.completed_count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="upcoming-heading">
        <h2
          id="upcoming-heading"
          className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500"
        >
          Upcoming (next 5)
        </h2>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
            No upcoming incomplete assignments with due dates on or after
            today.
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
            {upcoming.map((item) => (
              <li
                key={item.assignment_id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="font-semibold text-slate-900">{item.title}</p>
                <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-medium text-slate-500">Course</dt>
                    <dd>{item.course_name}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-medium text-slate-500">Category</dt>
                    <dd>{item.category_name}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-medium text-slate-500">Due</dt>
                    <dd className="tabular-nums">{item.due_date}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-medium text-slate-500">Priority</dt>
                    <dd>{formatPriority(item.priority)}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-medium text-slate-500">Status</dt>
                    <dd>{formatStatus(item.status)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
