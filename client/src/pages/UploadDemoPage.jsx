import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FormError } from "../components/AuthForm.jsx";
import api from "../services/api.js";

export default function UploadDemoPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsUploading(true);

    const form = event.currentTarget;
    const file = form.elements.audio.files[0];
    if (!file) {
      setError("Choose an MP3 or WAV audio file.");
      setIsUploading(false);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("Audio file must be 20 MB or smaller.");
      setIsUploading(false);
      return;
    }

    const formData = new FormData();
    formData.append("title", form.elements.title.value);
    formData.append("description", form.elements.description.value);
    formData.append("genres", form.elements.genres.value);
    formData.append("audio", file);

    try {
      await api.post("/demos", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate("/my-demos", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to upload your demo.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <div className="flex items-center gap-4">
            <Link className="text-sm text-white/55 hover:text-white" to="/my-demos">My demos</Link>
            <Link className="text-sm text-white/55 hover:text-white" to="/demos">Explore demos</Link>
          </div>
        </header>
        <section className="py-10 sm:py-14">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">Put it out there</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Share a demo.</h1>
          <p className="mt-3 text-sm leading-6 text-white/50">It doesn't have to be finished. Give people a feel for the sound and tell them what you're looking for.</p>

          <form className="mt-8 space-y-5 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Demo title
              <input className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="title" minLength={2} maxLength={120} required />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Description
              <textarea className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="description" maxLength={2000} rows={4} placeholder="What are you working on? Who would you love to collaborate with?" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Genres <span className="text-white/35">(comma separated)</span>
              <input className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="genres" placeholder="indie folk, dream pop" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Audio file <span className="text-white/35">(MP3 or WAV, max 20 MB)</span>
              <input className="block w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white/65 file:mr-3 file:rounded-lg file:border-0 file:bg-lime file:px-3 file:py-2 file:font-semibold file:text-ink" name="audio" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" required />
            </label>
            {error && <FormError>{error}</FormError>}
            <button className="rounded-full bg-lime px-6 py-3 text-sm font-bold text-ink transition hover:bg-[#e5ff9a] disabled:cursor-not-allowed disabled:opacity-60" disabled={isUploading}>
              {isUploading ? "Uploading demo…" : "Share demo"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
