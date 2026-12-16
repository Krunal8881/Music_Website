import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthLink } from "../components/AuthForm.jsx";
import DemoCard from "../components/DemoCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import usePaginatedList from "../hooks/usePaginatedList.js";

export default function ExploreDemosPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [genreInput, setGenreInput] = useState("");
  const [genre, setGenre] = useState("");
  const [page, setPage] = useState(1);
  const {
    items: demos,
    setItems: setDemos,
    totalPages,
    isLoading,
    error,
  } = usePaginatedList(
    "/demos",
    { page, limit: 9, genre: genre || undefined },
    "Unable to load demos.",
  );

  function updateDemo(updatedDemo, deletedId) {
    if (deletedId) {
      setDemos((current) => current.filter((demo) => demo._id !== deletedId));
      return;
    }
    setDemos((current) =>
      current.map((demo) => (demo._id === updatedDemo._id ? updatedDemo : demo)),
    );
  }

  function applyGenre(event) {
    event.preventDefault();
    setPage(1);
    setGenre(genreInput.trim().toLowerCase());
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Link className="font-semibold tracking-tight text-lime" to="/">Sound Stage</Link>
          <div className="flex items-center gap-4 text-sm">
            {user ? (
              <>
                <Link className="text-white/60 hover:text-white" to="/profile">Profile</Link>
                <Link className="rounded-full bg-lime px-4 py-2 font-semibold text-ink" state={{ backgroundLocation: location }} to="/upload">Upload a demo</Link>
              </>
            ) : (
              <AuthLink className="rounded-full bg-lime px-4 py-2 font-semibold text-ink" to="/login">Log in to upload</AuthLink>
            )}
          </div>
        </header>

        <section className="py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-lime">The listening room</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Demos in progress.</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">Listen to what musicians are making, and find the sound you want to build on.</p>
            </div>
            <form className="flex w-full max-w-sm gap-2" onSubmit={applyGenre}>
              <label className="sr-only" htmlFor="genre-filter">Filter by genre</label>
              <input id="genre-filter" className="min-w-0 flex-1 rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white outline-none focus:border-lime/50" placeholder="Filter by genre" value={genreInput} onChange={(event) => setGenreInput(event.target.value)} />
              <button className="rounded-full border border-white/15 px-4 py-2.5 text-sm text-white/75 hover:border-white/35" type="submit">Filter</button>
              {genre && <button className="text-sm text-white/45 hover:text-white" type="button" onClick={() => { setGenreInput(""); setGenre(""); setPage(1); }}>Clear</button>}
            </form>
          </div>
        </section>

        {error && <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Finding the latest demos…</p>
        ) : demos.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {demos.map((demo) => <DemoCard key={demo._id} demo={demo} onChanged={updateDemo} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
            <p className="text-lg font-medium">No demos found{genre ? ` for “${genre}”` : ""}.</p>
            <p className="mt-2 text-sm text-white/45">Try another genre or be the first to share a track.</p>
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-5 text-sm" aria-label="Demo pages">
            <button className="text-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-30" disabled={page === 1 || isLoading} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <span className="text-white/40">Page {page} of {totalPages}</span>
            <button className="text-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-30" disabled={page >= totalPages || isLoading} onClick={() => setPage((current) => current + 1)}>Next</button>
          </nav>
        )}
      </div>
    </main>
  );
}
