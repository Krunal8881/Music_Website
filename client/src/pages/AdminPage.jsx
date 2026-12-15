import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

const sections = [
  { id: "users", label: "Users" },
  { id: "demos", label: "Demos" },
  { id: "projects", label: "Projects" },
  { id: "comments", label: "Comments" },
];

const endpointBySection = {
  users: "/admin/users",
  demos: "/admin/demos",
  projects: "/admin/projects",
  comments: "/admin/comments",
};

function ActionButton({ children, onClick, danger = false, disabled = false }) {
  return (
    <button
      className={`rounded-full border px-3 py-1.5 text-xs transition disabled:opacity-50 ${
        danger
          ? "border-red-300/20 text-red-200 hover:bg-red-400/10"
          : "border-white/15 text-white/70 hover:bg-white/[0.05]"
      }`}
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export default function AdminPage() {
  const { user } = useAuth();
  const [section, setSection] = useState("users");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    api
      .get(endpointBySection[section], {
        params: {
          page,
          limit: 12,
          ...(section === "users" && appliedSearch ? { q: appliedSearch } : {}),
        },
      })
      .then(({ data }) => {
        if (!active) return;
        setTotalPages(data.totalPages);
        setTotal(data.total);
        if (data.totalPages > 0 && page > data.totalPages) {
          setPage(data.totalPages);
          return;
        }
        setItems(data.items);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load admin records.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section, page, appliedSearch, refreshKey]);

  if (!user?.isAdmin) return <Navigate to="/" replace />;

  async function changeUserStatus(target) {
    const nextActive = !target.isActive;
    const action = nextActive ? "reactivate" : "suspend";
    if (!window.confirm(`${action[0].toUpperCase()}${action.slice(1)} ${target.name}'s account?`)) {
      return;
    }

    setBusyId(target._id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/admin/users/${target._id}/status`, {
        isActive: nextActive,
      });
      setItems((current) =>
        current.map((item) => (item._id === target._id ? data.user : item)),
      );
      setNotice(`${target.name}'s account is ${nextActive ? "active" : "suspended"}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update this account.");
    } finally {
      setBusyId("");
    }
  }

  async function deleteRecord(item) {
    const label =
      section === "demos"
        ? `demo “${item.title}” and its comments`
        : section === "projects"
          ? `project “${item.title}” and its invitations`
          : "this comment";
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;

    const resourceId = item._id;
    setBusyId(resourceId);
    setError("");
    setNotice("");
    try {
      await api.delete(`/admin/${section}/${resourceId}`);
      setNotice("Record deleted.");
      setRefreshKey((current) => current + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete this record.");
    } finally {
      setBusyId("");
    }
  }

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  }

  function renderItem(item) {
    if (section === "users") {
      return (
        <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-ink/60 p-4" key={item._id}>
          <div className="min-w-0">
            <p className="truncate font-medium">{item.name}</p>
            <p className="mt-1 break-all text-sm text-white/45">{item.email}</p>
            <p className="mt-1 text-xs capitalize text-white/40">
              {item.role} · {item.location || "Location not set"} ·{" "}
              {item.isActive ? "Active" : "Suspended"}
              {item.isAdmin ? " · Administrator" : ""}
            </p>
          </div>
          {item.isAdmin ? (
            <span className="rounded-full bg-lime/10 px-3 py-1.5 text-xs text-lime">Admin</span>
          ) : (
            <ActionButton
              onClick={() => changeUserStatus(item)}
              disabled={busyId === item._id}
              danger={item.isActive}
            >
              {busyId === item._id
                ? "Saving…"
                : item.isActive
                  ? "Suspend"
                  : "Reactivate"}
            </ActionButton>
          )}
        </article>
      );
    }

    if (section === "demos") {
      return (
        <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-ink/60 p-4" key={item._id}>
          <div className="min-w-0">
            <p className="truncate font-medium">{item.title}</p>
            <p className="mt-1 text-sm text-white/45">
              By {item.owner?.name || "Unknown musician"} · {item.owner?.email || "No email"}
            </p>
            <p className="mt-1 text-xs capitalize text-white/40">{item.genres.join(" · ") || "No genres"}</p>
          </div>
          <ActionButton
            onClick={() => deleteRecord(item)}
            disabled={busyId === item._id}
            danger
          >
            {busyId === item._id ? "Deleting…" : "Delete demo"}
          </ActionButton>
        </article>
      );
    }

    if (section === "projects") {
      return (
        <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-ink/60 p-4" key={item._id}>
          <div className="min-w-0">
            <p className="truncate font-medium">{item.title}</p>
            <p className="mt-1 text-sm text-white/45">
              By {item.creator?.name || "Unknown musician"} · {item.type}
            </p>
            <p className="mt-1 text-xs capitalize text-white/40">{item.status} · {item.genres.join(" · ")}</p>
          </div>
          <ActionButton
            onClick={() => deleteRecord(item)}
            disabled={busyId === item._id}
            danger
          >
            {busyId === item._id ? "Deleting…" : "Delete project"}
          </ActionButton>
        </article>
      );
    }

    return (
      <article className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-white/10 bg-ink/60 p-4" key={item._id}>
        <div className="min-w-0">
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-white/80">{item.body}</p>
          <p className="mt-2 text-xs text-white/40">
            {item.author?.name || "Unknown user"} on {item.demo?.title || "a removed demo"}
          </p>
        </div>
        <ActionButton
          onClick={() => deleteRecord(item)}
          disabled={busyId === item._id}
          danger
        >
          {busyId === item._id ? "Deleting…" : "Delete comment"}
        </ActionButton>
      </article>
    );
  }

  return (
    <main className="min-h-screen bg-ink px-4 py-6 text-white sm:px-7">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/">Home</Link>
            <Link className="text-white/55 hover:text-white" to="/profile">Profile</Link>
          </nav>
        </header>

        <section className="py-8 sm:py-10">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">Moderation tools</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Admin dashboard</h1>
              <p className="mt-2 text-sm text-white/45">Manage accounts and review community content.</p>
            </div>
            <p className="text-sm text-white/40">{total} {section}</p>
          </div>
        </section>

        <nav className="flex flex-wrap gap-2 border-b border-white/10 pb-4" aria-label="Admin sections">
          {sections.map((entry) => (
            <button
              className={`rounded-full px-4 py-2 text-sm transition ${
                section === entry.id
                  ? "bg-lime font-semibold text-ink"
                  : "border border-white/10 text-white/60 hover:text-white"
              }`}
              key={entry.id}
              onClick={() => {
                setSection(entry.id);
                setPage(1);
                setError("");
                setNotice("");
              }}
            >
              {entry.label}
            </button>
          ))}
        </nav>

        {section === "users" && (
          <form className="mt-5 flex gap-2" onSubmit={applySearch}>
            <label className="sr-only" htmlFor="admin-user-search">Search users</label>
            <input
              id="admin-user-search"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-sm text-white outline-none focus:border-lime/50"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={80}
              placeholder="Search by name or email"
            />
            <button className="rounded-xl bg-white/10 px-4 py-2.5 text-sm text-white/80 hover:bg-white/15">
              Search
            </button>
          </form>
        )}

        {error && <p className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {notice && <p className="mt-5 text-sm text-lime" role="status">{notice}</p>}

        <section className="mt-5 space-y-3" aria-live="polite">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-white/45">Loading {section}…</p>
          ) : items.length ? (
            items.map(renderItem)
          ) : (
            <p className="rounded-xl border border-dashed border-white/15 px-5 py-12 text-center text-sm text-white/45">
              No {section} found.
            </p>
          )}
        </section>

        {totalPages > 1 && (
          <nav className="mt-6 flex items-center justify-center gap-5 text-sm" aria-label="Admin pages">
            <button
              className="text-white/60 hover:text-white disabled:opacity-30"
              disabled={page === 1 || isLoading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>
            <span className="text-white/40">Page {page} of {totalPages}</span>
            <button
              className="text-white/60 hover:text-white disabled:opacity-30"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </main>
  );
}
