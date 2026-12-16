import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import DemoCard from "../components/DemoCard.jsx";
import usePaginatedList from "../hooks/usePaginatedList.js";

export default function MyDemosPage() {
  const [page, setPage] = useState(1);
  const location = useLocation();
  const {
    items: demos,
    setItems: setDemos,
    totalPages,
    isLoading,
    error,
  } = usePaginatedList("/demos/mine", { page, limit: 9 }, "Unable to load your demos.");

  function updateDemo(updatedDemo, deletedId) {
    if (deletedId) {
      setDemos((current) => current.filter((demo) => demo._id !== deletedId));
      return;
    }
    setDemos((current) =>
      current.map((demo) => (demo._id === updatedDemo._id ? updatedDemo : demo)),
    );
  }

  return (
    <section className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime">Your listening room</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">My demos.</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/55">
            Listen to and manage the songs you have shared with the community.
          </p>
        </div>
        <Link
          className="rounded-full bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#e5ff9a]"
          to="/upload"
          state={{ backgroundLocation: location }}
        >
          Upload a demo
        </Link>
      </header>

      {error && (
        <p className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="py-16 text-center text-sm text-white/45">Loading your demos…</p>
      ) : demos.length ? (
        <div className="mt-7 grid gap-4 md:grid-cols-2">
          {demos.map((demo) => (
            <DemoCard key={demo._id} demo={demo} onChanged={updateDemo} />
          ))}
        </div>
      ) : (
        <div className="mt-7 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="text-lg font-medium">You haven’t uploaded a demo yet.</p>
          <p className="mt-2 text-sm text-white/45">Share a song to get feedback and find collaborators.</p>
          <Link className="mt-5 inline-flex rounded-full bg-lime px-5 py-2.5 text-sm font-semibold text-ink" state={{ backgroundLocation: location }} to="/upload">
            Upload your first demo
          </Link>
        </div>
      )}

      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-5 text-sm" aria-label="Your demo pages">
          <button
            className="text-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            disabled={page === 1 || isLoading}
            onClick={() => setPage((current) => current - 1)}
            type="button"
          >
            Previous
          </button>
          <span className="text-white/40">Page {page} of {totalPages}</span>
          <button
            className="text-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((current) => current + 1)}
            type="button"
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
