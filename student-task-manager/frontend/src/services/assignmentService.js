import api from "./api";

function buildQuery(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.course_id != null && filters.course_id !== "") {
    params.set("course_id", String(filters.course_id));
  }
  if (filters.category_id != null && filters.category_id !== "") {
    params.set("category_id", String(filters.category_id));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function getAssignments(filters = {}) {
  const { data } = await api.get(`/assignments${buildQuery(filters)}`);
  return data;
}

export async function createAssignment(body) {
  const { data } = await api.post("/assignments", body);
  return data;
}

export async function updateAssignment(id, body) {
  const { data } = await api.put(`/assignments/${id}`, body);
  return data;
}

export async function deleteAssignment(id) {
  await api.delete(`/assignments/${id}`);
}
