import { useState } from "react";
import { Link } from "react-router-dom";
import ProjectCard from "../components/ProjectCard.jsx";
import usePaginatedList from "../hooks/usePaginatedList.js";

export default function ProjectsPage({ mine = false }) {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [genre, setGenre] = useState("");
  const [page, setPage] = useState(1);
  const { items: projects, totalPages, isLoading, error } = usePaginatedList(
    mine ? "/projects/mine" : "/projects",
    {
      page,
      limit: 9,
      type: type || undefined,
      status: status || undefined,
      genre: genre.trim() || undefined,
    },
    "Unable to load projects.",
  );

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/my-projects">My projects</Link>
            <Link className="text-white/55 hover:text-white" to="/invites">Invites</Link>
            <Link className="text-white/55 hover:text-white" to="/musicians">Musicians</Link>
            <Link className="rounded-full bg-lime px-4 py-2 font-semibold text-ink" to="/projects/new">Start a project</Link>
          </nav>
        </header>
        <section className="py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-lime">{mine ? "Your collaborations" : "Make something together"}</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{mine ? "My projects." : "Projects looking for a sound."}</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">{mine ? "Projects you started or joined." : "Find a recording or production project and bring your part to it."}</p>
            </div>
            {!mine && (
              <div className="flex flex-wrap gap-2">
                <select className="rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white/70" value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}>
                  <option value="">All types</option>
                  <option value="recording">Recording</option>
                  <option value="production">Production</option>
                </select>
                <select className="rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white/70" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                  <option value="">All statuses</option>
                  <option value="recruiting">Recruiting</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
                <input className="w-36 rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white outline-none focus:border-lime/50" aria-label="Filter projects by genre" placeholder="Genre" value={genre} onChange={(event) => { setGenre(event.target.value); setPage(1); }} maxLength={32} />
              </div>
            )}
          </div>
        </section>

        {error && <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Loading projects…</p>
        ) : projects.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => <ProjectCard key={project._id} project={project} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
            <p className="text-lg font-medium">{mine ? "No projects yet." : "No projects match those filters."}</p>
            <p className="mt-2 text-sm text-white/45">{mine ? "Start a recording or production project to find collaborators." : "Try another filter or start a project of your own."}</p>
            {mine && <Link className="mt-5 inline-flex rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-ink" to="/projects/new">Create a project</Link>}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-5 text-sm" aria-label="Project pages">
            <button className="text-white/60 hover:text-white disabled:opacity-30" disabled={page === 1 || isLoading} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span className="text-white/40">Page {page} of {totalPages}</span>
            <button className="text-white/60 hover:text-white disabled:opacity-30" disabled={page >= totalPages || isLoading} onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </div>
    </main>
  );
}
