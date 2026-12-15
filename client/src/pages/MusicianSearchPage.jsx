import { useState } from "react";
import { Link } from "react-router-dom";
import { USER_ROLES } from "../utils/roles.js";
import usePaginatedList from "../hooks/usePaginatedList.js";
import getMediaUrl from "../utils/mediaUrl.js";

function MusicianCard({ musician }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = musician.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <Link to={`/musicians/${musician.id}`} className="musician-card group">
      <div className="musician-card-header">
        {musician.photoUrl && !imageFailed ? (
          <img className="musician-card-photo" src={getMediaUrl(musician.photoUrl)} alt={`${musician.name}'s profile`} onError={() => setImageFailed(true)} />
        ) : (
          <span className="artist-avatar-placeholder musician-card-photo musician-card-placeholder">{initials}</span>
        )}
        <div className="musician-card-heading">
          <h2 className="musician-card-name">{musician.name}</h2>
          <p className="musician-card-meta">
            <span className="musician-card-role">{musician.role}</span>
            {musician.location && <span className="musician-card-location">{musician.location}</span>}
          </p>
        </div>
      </div>
      {musician.bio && <p className="musician-card-bio">{musician.bio}</p>}
      {musician.skills.length > 0 && (
        <p className="musician-card-skills">{musician.skills.slice(0, 4).join(" · ")}</p>
      )}
      <div className="musician-card-genres">
        {musician.genres.slice(0, 5).map((genre) => (
          <span key={genre} className="genre-chip rounded-full border border-lime/15 bg-lime/[0.06] px-2.5 py-1 text-[11px] capitalize text-lime">{genre}</span>
        ))}
      </div>
      <span className="musician-card-cta">View profile</span>
    </Link>
  );
}

export default function MusicianSearchPage() {
  const [filters, setFilters] = useState({ q: "", role: "", genre: "", location: "" });
  const [form, setForm] = useState(filters);
  const [page, setPage] = useState(1);
  const { items: musicians, totalPages, isLoading, error } = usePaginatedList(
    "/users/search",
    { ...filters, page, limit: 12 },
    "Unable to search musicians.",
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setFilters({
      q: form.q.trim(),
      role: form.role,
      genre: form.genre.trim().toLowerCase(),
      location: form.location.trim(),
    });
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/demos">Explore demos</Link>
            <Link className="text-white/55 hover:text-white" to="/profile">Your profile</Link>
          </nav>
        </header>
        <section className="py-10 sm:py-14">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">Find your people</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Musicians, in tune.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">Search independent musicians by name, role, genre, or where they make music.</p>

          <form className="mt-8 grid gap-3 rounded-2xl border border-white/10 bg-panel p-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={submitSearch}>
            <label className="sr-only" htmlFor="musician-name">Name</label>
            <input id="musician-name" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="q" placeholder="Name" value={form.q} onChange={updateForm} maxLength={80} />
            <label className="sr-only" htmlFor="musician-role">Role</label>
            <select id="musician-role" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white/75 outline-none focus:border-lime/50" name="role" value={form.role} onChange={updateForm}>
              <option value="">All roles</option>
              {USER_ROLES.map((role) => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
            </select>
            <label className="sr-only" htmlFor="musician-genre">Genre</label>
            <input id="musician-genre" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="genre" placeholder="Genre" value={form.genre} onChange={updateForm} maxLength={32} />
            <label className="sr-only" htmlFor="musician-location">Location</label>
            <input id="musician-location" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="location" placeholder="Location" value={form.location} onChange={updateForm} maxLength={120} />
            <button className="rounded-xl bg-lime px-5 py-3 text-sm font-bold text-ink transition hover:bg-[#e5ff9a]" type="submit">Search</button>
          </form>
        </section>

        {error && <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Finding musicians…</p>
        ) : musicians.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {musicians.map((musician) => <MusicianCard key={musician.id} musician={musician} />)}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center text-white/55">No musicians match those filters yet. Try broadening your search.</p>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-5 text-sm" aria-label="Musician search pages">
            <button className="text-white/60 hover:text-white disabled:opacity-30" disabled={page === 1 || isLoading} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span className="text-white/40">Page {page} of {totalPages}</span>
            <button className="text-white/60 hover:text-white disabled:opacity-30" disabled={page >= totalPages || isLoading} onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </div>
    </main>
  );
}
