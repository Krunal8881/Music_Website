import { useState } from "react";
import { Link } from "react-router-dom";
import AccessibleSelect from "../components/AccessibleSelect.jsx";
import ProjectCard from "../components/ProjectCard.jsx";
import usePaginatedList from "../hooks/usePaginatedList.js";

const PROJECT_TYPE_OPTIONS = [
  { value: "recording", label: "Recording" },
  { value: "production", label: "Production" },
];

const PROJECT_STATUS_OPTIONS = [
  { value: "recruiting", label: "Recruiting" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
];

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
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/my-projects">My projects</Link>
            <Link className="text-white/55 hover:text-white" to="/invites">Invites</Link>
            <Link className="text-white/55 hover:text-white" to="/musicians">Musicians</Link>
            <Link className="rounded-full bg-lime px-4 py-2 font-semibold text-ink" to="/projects/new">Start a project</Link>
          </nav>
        </header>
        <section className="projects-filter-section projects-listing-heading py-10 sm:py-14">
          <p className="projects-listing-eyebrow text-xs font-bold uppercase tracking-[0.22em] text-lime">{mine ? "Your collaborations" : "Make something together"}</p>
          <div className="projects-listing-layout mt-3 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="projects-listing-title text-5xl font-semibold tracking-tight sm:text-6xl xl:text-7xl">
                {mine ? <>My <span>projects.</span></> : <>Projects looking for <span>a sound.</span></>}
              </h1>
              <p className="projects-listing-description mt-3 max-w-xl text-sm leading-6 text-white/50">{mine ? "Projects you started or joined." : "Find a recording or production project and bring your part to it."}</p>
            </div>
            {!mine && (
              <div className="projects-filter-controls flex flex-wrap gap-2">
                <AccessibleSelect
                  ariaLabel="Project type"
                  className="projects-type-filter"
                  onChange={(value) => { setType(value); setPage(1); }}
                  options={PROJECT_TYPE_OPTIONS}
                  placeholder="All types"
                  value={type}
                />
                <AccessibleSelect
                  ariaLabel="Project status"
                  className="projects-status-filter"
                  onChange={(value) => { setStatus(value); setPage(1); }}
                  options={PROJECT_STATUS_OPTIONS}
                  placeholder="All statuses"
                  value={status}
                />
                <input className="projects-genre-filter w-36 rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white outline-none focus:border-lime/50" aria-label="Filter projects by genre" placeholder="Genre" value={genre} onChange={(event) => { setGenre(event.target.value); setPage(1); }} maxLength={32} />
              </div>
            )}
          </div>
        </section>

        {error && <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {!error && !isLoading && projects.length > 0 && (
          <div className="projects-listing-summary" aria-live="polite">
            <span>{mine ? "Your project board" : "Find your next collaboration"}</span>
            <span>{projects.length} {projects.length === 1 ? "project" : "projects"} shown</span>
          </div>
        )}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Loading projects…</p>
        ) : projects.length ? (
          <div className="projects-listing-grid grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => <ProjectCard key={project._id} project={project} />)}
          </div>
        ) : (
          <div className="projects-listing-empty rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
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
