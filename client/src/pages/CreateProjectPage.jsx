import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FormError } from "../components/AuthForm.jsx";
import api from "../services/api.js";

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSaving(true);
    const formData = new FormData(event.currentTarget);

    try {
      const { data } = await api.post("/projects", {
        title: formData.get("title"),
        description: formData.get("description"),
        type: formData.get("type"),
        genres: formData.get("genres"),
        rolesNeeded: formData.get("rolesNeeded"),
      });
      navigate(`/projects/${data.project._id}`, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create the project.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <Link className="text-sm text-white/55 hover:text-white" to="/projects">All projects</Link>
        </header>
        <section className="py-10 sm:py-14">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">Bring the idea together</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Start a project.</h1>
          <p className="mt-3 text-sm leading-6 text-white/50">Give collaborators the short version: what you're making, and who would make it better.</p>
          <form className="mt-8 space-y-5 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Project name
              <input className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="title" minLength={2} maxLength={120} required />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Project type
              <select className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="type" defaultValue="recording">
                <option value="recording">Recording</option>
                <option value="production">Production</option>
              </select>
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Description
              <textarea className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="description" minLength={10} maxLength={3000} rows={5} required placeholder="What are you building? What kind of collaborators are you looking for?" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Genres <span className="text-white/35">(comma separated)</span>
              <input className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="genres" placeholder="indie folk, dream pop" />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Roles needed <span className="text-white/35">(comma separated)</span>
              <input className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="rolesNeeded" placeholder="drummer, mixing engineer" />
            </label>
            {error && <FormError>{error}</FormError>}
            <button className="rounded-full bg-lime px-6 py-3 text-sm font-bold text-ink disabled:opacity-60" disabled={isSaving}>
              {isSaving ? "Creating…" : "Create project"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
