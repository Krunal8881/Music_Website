import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import getMediaUrl from "../utils/mediaUrl.js";

export default function DemoCard({ demo, onChanged }) {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const ownerId = demo.owner?._id || demo.owner?.id;
  const isOwner = user && ownerId === user.id;

  async function handleEdit(event) {
    event.preventDefault();
    setError("");
    setIsSaving(true);

    const form = event.currentTarget;
    const formData = new FormData();
    formData.append("title", form.elements.title.value);
    formData.append("description", form.elements.description.value);
    formData.append("genres", form.elements.genres.value);
    const audio = form.elements.audio.files[0];
    if (audio) formData.append("audio", audio);

    try {
      const { data } = await api.patch(`/demos/${demo._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setIsEditing(false);
      onChanged(data.demo);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update this demo.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete “${demo.title}”? This cannot be undone.`)) return;
    setError("");

    try {
      await api.delete(`/demos/${demo._id}`);
      onChanged(null, demo._id);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete this demo.");
    }
  }

  return (
    <article className="rounded-2xl border border-white/10 bg-panel p-5">
      {isEditing ? (
        <form className="space-y-4" onSubmit={handleEdit}>
          <label className="block space-y-2 text-sm text-white/70">
            Title
            <input className="w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-white" name="title" defaultValue={demo.title} minLength={2} maxLength={120} required />
          </label>
          <label className="block space-y-2 text-sm text-white/70">
            Description
            <textarea className="w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-white" name="description" defaultValue={demo.description} maxLength={2000} rows={3} />
          </label>
          <label className="block space-y-2 text-sm text-white/70">
            Genres <span className="text-white/35">(comma separated)</span>
            <input className="w-full rounded-lg border border-white/10 bg-ink px-3 py-2 text-white" name="genres" defaultValue={demo.genres.join(", ")} />
          </label>
          <label className="block space-y-2 text-sm text-white/70">
            Replace audio <span className="text-white/35">(optional, MP3/WAV, max 20 MB)</span>
            <input className="block w-full text-xs text-white/55 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" name="audio" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" />
          </label>
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button className="rounded-full bg-lime px-4 py-2 text-xs font-bold text-ink disabled:opacity-60" disabled={isSaving}>{isSaving ? "Saving…" : "Save changes"}</button>
            <button className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/70" type="button" onClick={() => { setIsEditing(false); setError(""); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-white/45">
                {demo.owner?.name || "La Vida Music musician"}
                {demo.owner?.location ? ` · ${demo.owner.location}` : ""}
              </p>
              <Link to={`/demos/${demo._id}`} className="mt-1 inline-block text-xl font-semibold tracking-tight hover:text-lime">
                {demo.title}
              </Link>
            </div>
            <span className="shrink-0 rounded-full bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-white/50">{demo.audioFormat}</span>
          </div>
          {demo.description && <p className="mt-3 text-sm leading-6 text-white/60">{demo.description}</p>}
          <audio className="mt-5 w-full" controls preload="none" src={getMediaUrl(demo.audioUrl)}>
            Your browser does not support audio playback.
          </audio>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {demo.genres.map((genre) => (
                <span key={genre} className="genre-chip rounded-full border border-lime/15 bg-lime/[0.06] px-3 py-1 text-xs capitalize text-lime">{genre}</span>
              ))}
            </div>
            {isOwner && (
              <div className="flex gap-3">
                <button className="text-xs text-white/55 transition hover:text-white" onClick={() => setIsEditing(true)}>Edit</button>
                <button className="text-xs text-red-300/70 transition hover:text-red-200" onClick={handleDelete}>Delete</button>
              </div>
            )}
          </div>
          {error && <p className="mt-3 text-sm text-red-300" role="alert">{error}</p>}
        </>
      )}
    </article>
  );
}
