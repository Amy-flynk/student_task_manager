import api from "./api";

export async function getNotes(assignmentId) {
  const { data } = await api.get(`/assignments/${assignmentId}/notes`);
  return data;
}

export async function createNote(assignmentId, body) {
  const { data } = await api.post(`/assignments/${assignmentId}/notes`, body);
  return data;
}

export async function updateNote(assignmentId, noteId, body) {
  const { data } = await api.put(
    `/assignments/${assignmentId}/notes/${noteId}`,
    body
  );
  return data;
}

export async function deleteNote(assignmentId, noteId) {
  await api.delete(`/assignments/${assignmentId}/notes/${noteId}`);
}
