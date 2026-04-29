import { useCallback, useEffect, useState } from "react";
import {
  createNote,
  deleteNote,
  getNotes,
  updateNote,
} from "../services/noteService.js";

const MAX_LEN = 1000;

function formatCreated(value) {
  if (value == null) return "";
  if (typeof value === "string") {
    return value.length >= 16 ? value.slice(0, 16).replace("T", " ") : value;
  }
  if (value instanceof Date) {
    return value.toLocaleString();
  }
  return String(value);
}

export default function AssignmentNotes({ assignmentId }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newText, setNewText] = useState("");
  const [newError, setNewError] = useState("");
  const [savingNew, setSavingNew] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editError, setEditError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadNotes = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const data = await getNotes(assignmentId);
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Failed to load notes.";
      setError(msg);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  function validateText(text, setErr) {
    const t = text.trim();
    if (!t) {
      setErr("Note text is required.");
      return null;
    }
    if (t.length > MAX_LEN) {
      setErr(`Note must be at most ${MAX_LEN} characters.`);
      return null;
    }
    setErr("");
    return t;
  }

  async function handleAdd(e) {
    e.preventDefault();
    const t = validateText(newText, setNewError);
    if (!t) return;
    setSavingNew(true);
    try {
      await createNote(assignmentId, { note_text: t });
      setNewText("");
      setNewError("");
      await loadNotes();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not add note.";
      window.alert(msg);
    } finally {
      setSavingNew(false);
    }
  }

  function startEdit(note) {
    setEditingId(note.note_id);
    setEditText(note.note_text ?? "");
    setEditError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
    setEditError("");
  }

  async function handleSaveEdit(noteId) {
    const t = validateText(editText, setEditError);
    if (!t) return;
    setBusyId(noteId);
    try {
      await updateNote(assignmentId, noteId, { note_text: t });
      cancelEdit();
      await loadNotes();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not update note.";
      window.alert(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(note) {
    if (!window.confirm("Delete this note?")) return;
    setBusyId(note.note_id);
    try {
      await deleteNote(assignmentId, note.note_id);
      if (editingId === note.note_id) cancelEdit();
      await loadNotes();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        "Could not delete note.";
      window.alert(msg);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600">
        Loading notes…
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        role="alert"
      >
        {error}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-inner">
      <h4 className="text-sm font-semibold text-slate-900">Notes</h4>

      <form onSubmit={handleAdd} className="mt-3 space-y-2">
        <label htmlFor={`note-new-${assignmentId}`} className="sr-only">
          New note
        </label>
        <textarea
          id={`note-new-${assignmentId}`}
          rows={3}
          maxLength={MAX_LEN}
          value={newText}
          onChange={(e) => {
            setNewText(e.target.value);
            if (newError) setNewError("");
          }}
          placeholder="Add a note…"
          disabled={savingNew}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-50"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            {newText.trim().length}/{MAX_LEN}
          </span>
          <button
            type="submit"
            disabled={savingNew}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shadow hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500 disabled:opacity-60"
          >
            {savingNew ? "Saving…" : "Add note"}
          </button>
        </div>
        {newError ? (
          <p className="text-xs text-red-700">{newError}</p>
        ) : null}
      </form>

      <div className="mt-5 border-t border-slate-200 pt-4">
        {notes.length === 0 ? (
          <p className="text-center text-sm text-slate-500">No notes yet.</p>
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => (
              <li
                key={note.note_id}
                className="rounded-lg border border-slate-100 bg-slate-50/80 p-3"
              >
                {editingId === note.note_id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      maxLength={MAX_LEN}
                      value={editText}
                      onChange={(e) => {
                        setEditText(e.target.value);
                        if (editError) setEditError("");
                      }}
                      disabled={busyId === note.note_id}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400 disabled:bg-slate-100"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {editText.trim().length}/{MAX_LEN}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === note.note_id}
                          onClick={() => handleSaveEdit(note.note_id)}
                          className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          disabled={busyId === note.note_id}
                          onClick={cancelEdit}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                    {editError ? (
                      <p className="text-xs text-red-700">{editError}</p>
                    ) : null}
                  </div>
                ) : (
                  <>
                    <p className="whitespace-pre-wrap text-sm text-slate-800">
                      {note.note_text}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {formatCreated(note.created_at)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId != null}
                        onClick={() => startEdit(note)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busyId != null}
                        onClick={() => handleDelete(note)}
                        className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
