import { useState } from "react";
import { Link } from "react-router-dom";
import { AudioLines, Check, Headphones, MapPin, Pencil, Trash2 } from "lucide-react";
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
    <article className="demo-library-card">
      {isEditing ? (
        <form className="demo-card-edit-form" onSubmit={handleEdit}>
          <div className="demo-card-edit-heading">
            <span className="demo-card-edit-icon"><AudioLines aria-hidden="true" size={18} /></span>
            <div>
              <p>Update your track</p>
              <h2>Edit demo details</h2>
              <span>Refine your description, genres, or audio file.</span>
            </div>
          </div>
          <label className="demo-card-edit-field">
            <span className="demo-card-edit-label">Title</span>
            <input className="demo-card-edit-control" name="title" defaultValue={demo.title} minLength={2} maxLength={120} required />
          </label>
          <label className="demo-card-edit-field">
            <span className="demo-card-edit-label">Description</span>
            <textarea className="demo-card-edit-control" name="description" defaultValue={demo.description} maxLength={2000} rows={3} />
          </label>
          <label className="demo-card-edit-field">
            <span className="demo-card-edit-label">Genres <span>(comma separated)</span></span>
            <input className="demo-card-edit-control" name="genres" defaultValue={demo.genres.join(", ")} />
          </label>
          <label className="demo-card-edit-field">
            <span className="demo-card-edit-label">Replace audio <span>(optional, MP3/WAV, max 20 MB)</span></span>
            <input className="demo-card-edit-file" name="audio" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" />
          </label>
          {error && <p className="demo-card-edit-error" role="alert">{error}</p>}
          <div className="demo-card-edit-actions">
            <button className="demo-card-edit-submit" disabled={isSaving}>{isSaving ? "Saving…" : <><Check aria-hidden="true" size={15} />Save changes</>}</button>
            <button className="demo-card-edit-cancel" type="button" onClick={() => { setIsEditing(false); setError(""); }}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <div className="demo-card-header">
            <div className="demo-card-heading">
              <p className="demo-card-owner">
                {demo.owner?.name || "Sound Stage musician"}
                {demo.owner?.location && (
                  <>
                    <span className="demo-card-meta-separator" aria-hidden="true">·</span>
                    <span className="demo-card-location">
                      <MapPin aria-hidden="true" size={13} />
                      {demo.owner.location}
                    </span>
                  </>
                )}
              </p>
              <div className="demo-card-title-row">
                <span className="demo-card-icon"><AudioLines aria-hidden="true" size={18} /></span>
                <Link to={`/demos/${demo._id}`} className="demo-card-title">
                  {demo.title}
                </Link>
              </div>
            </div>
            <span className="demo-card-format"><AudioLines aria-hidden="true" size={13} />{demo.audioFormat}</span>
          </div>
          {demo.description && <p className="demo-card-description">{demo.description}</p>}
          <div className="demo-card-player">
            <p className="demo-card-player-label"><Headphones aria-hidden="true" size={14} /> Audio preview</p>
            <audio className="demo-audio-player" controls preload="none" src={getMediaUrl(demo.audioUrl)}>
              Your browser does not support audio playback.
            </audio>
          </div>
          <div className="demo-card-footer">
            <div className="demo-card-genres">
              {demo.genres.map((genre) => (
                <span key={genre} className="demo-card-genre">{genre}</span>
              ))}
            </div>
            {isOwner && (
              <div className="demo-card-actions">
                <button className="demo-card-action demo-card-edit" onClick={() => setIsEditing(true)} type="button"><Pencil aria-hidden="true" size={14} />Edit</button>
                <button className="demo-card-action demo-card-delete" onClick={handleDelete} type="button"><Trash2 aria-hidden="true" size={14} />Delete</button>
              </div>
            )}
          </div>
          {error && <p className="demo-card-error" role="alert">{error}</p>}
        </>
      )}
    </article>
  );
}
