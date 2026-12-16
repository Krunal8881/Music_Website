import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, AudioLines } from "lucide-react";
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
    <section className="my-demos-page mx-auto max-w-5xl">
      <header className="my-demos-heading flex flex-wrap items-end justify-between gap-5 border-b border-white/10 pb-6">
        <div>
          <p className="my-demos-eyebrow"><AudioLines aria-hidden="true" size={15} />Your listening room</p>
          <h1 className="my-demos-title mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">My <span>demos.</span></h1>
          <p className="my-demos-description mt-3 max-w-xl text-sm leading-6 text-white/55">
            Listen to and manage the songs you have shared with the community.
          </p>
        </div>
        <Link
          className="my-demos-upload"
          to="/upload"
          state={{ backgroundLocation: location }}
        >
          Upload a demo <ArrowUpRight aria-hidden="true" size={16} />
        </Link>
      </header>

      {error && (
        <p className="mt-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">
          {error}
        </p>
      )}
      {!error && !isLoading && demos.length > 0 && (
        <div className="my-demos-summary" aria-live="polite">
          <span>Your collection</span>
          <span>{demos.length} {demos.length === 1 ? "demo" : "demos"} shown</span>
        </div>
      )}
      {isLoading ? (
        <p className="py-16 text-center text-sm text-white/45">Loading your demos…</p>
      ) : demos.length ? (
        <div className="my-demos-grid mt-7 grid gap-4 md:grid-cols-2">
          {demos.map((demo) => (
            <DemoCard key={demo._id} demo={demo} onChanged={updateDemo} />
          ))}
        </div>
      ) : (
        <div className="my-demos-empty mt-7 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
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
