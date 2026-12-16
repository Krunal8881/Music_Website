import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, ChevronDown, MapPin, Search } from "lucide-react";
import { USER_ROLES } from "../utils/roles.js";
import usePaginatedList from "../hooks/usePaginatedList.js";
import getMediaUrl from "../utils/mediaUrl.js";

const ROLE_OPTIONS = [
  { value: "", label: "All roles" },
  ...USER_ROLES.map((role) => ({
    value: role,
    label: role[0].toUpperCase() + role.slice(1),
  })),
];

function RoleFilter({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const triggerRef = useRef(null);
  const selectedIndex = Math.max(
    0,
    ROLE_OPTIONS.findIndex((option) => option.value === value),
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    function closeOnOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    listRef.current
      ?.querySelector(`[data-option-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  function chooseRole(index) {
    onChange(ROLE_OPTIONS[index].value);
    setActiveIndex(index);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        setActiveIndex(selectedIndex);
        setIsOpen(true);
      } else {
        setActiveIndex((current) =>
          (current + direction + ROLE_OPTIONS.length) % ROLE_OPTIONS.length,
        );
      }
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex(event.key === "Home" ? 0 : ROLE_OPTIONS.length - 1);
      return;
    }

    if (isOpen && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      chooseRole(activeIndex);
    } else if (isOpen && event.key === "Escape") {
      event.preventDefault();
      setIsOpen(false);
    } else if (event.key === "Tab") {
      setIsOpen(false);
    }
  }

  return (
    <div className={`musician-role-select${isOpen ? " is-open" : ""}`} ref={containerRef}>
      <input name="role" type="hidden" value={value} />
      <button
        aria-activedescendant={isOpen ? `musician-role-option-${activeIndex}` : undefined}
        aria-controls={isOpen ? "musician-role-options" : undefined}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="musician-role-trigger"
        id="musician-role"
        onClick={() => {
          if (isOpen) {
            setIsOpen(false);
          } else {
            setActiveIndex(selectedIndex);
            setIsOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        type="button"
      >
        <span>{ROLE_OPTIONS[selectedIndex].label}</span>
        <ChevronDown aria-hidden="true" className={isOpen ? "is-open" : ""} size={17} />
      </button>
      {isOpen && (
        <div
          aria-label="Role options"
          className="musician-role-listbox"
          id="musician-role-options"
          ref={listRef}
          role="listbox"
        >
          {ROLE_OPTIONS.map((option, index) => (
            <div
              aria-selected={option.value === value}
              className="musician-role-option"
              data-active={index === activeIndex}
              data-option-index={index}
              id={`musician-role-option-${index}`}
              key={option.value || "all"}
              onClick={() => chooseRole(index)}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              role="option"
            >
              <span>{option.label}</span>
              {option.value === value && <Check aria-hidden="true" size={16} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
            {musician.location && (
              <span className="musician-card-location">
                <MapPin aria-hidden="true" size={13} />
                {musician.location}
              </span>
            )}
          </p>
        </div>
      </div>
      {musician.bio && <p className="musician-card-bio">{musician.bio}</p>}
      {musician.skills.length > 0 && (
        <div className="musician-card-skills" aria-label="Skills">
          {musician.skills.slice(0, 4).map((skill) => (
            <span className="musician-card-skill" key={skill}>{skill}</span>
          ))}
        </div>
      )}
      <div className="musician-card-genres">
        {musician.genres.slice(0, 5).map((genre) => (
          <span key={genre} className="musician-card-genre">{genre}</span>
        ))}
      </div>
      <span className="musician-card-cta">
        <span>View profile</span>
        <ArrowUpRight aria-hidden="true" size={16} />
      </span>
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
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/demos">Explore demos</Link>
            <Link className="text-white/55 hover:text-white" to="/profile">Your profile</Link>
          </nav>
        </header>
        <section className="musician-search-heading py-10 sm:py-14">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">Find your people</p>
          <h1 className="musician-search-title mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Musicians, <span>in tune.</span></h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">Search independent musicians by name, role, genre, or where they make music.</p>

          <form className="musician-search-form mt-8 grid gap-3 rounded-2xl border border-white/10 bg-panel p-4 sm:grid-cols-2 lg:grid-cols-5" onSubmit={submitSearch}>
            <label className="sr-only" htmlFor="musician-name">Name</label>
            <input id="musician-name" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="q" placeholder="Name" value={form.q} onChange={updateForm} maxLength={80} />
            <label className="sr-only" htmlFor="musician-role">Role</label>
            <RoleFilter
              value={form.role}
              onChange={(role) => setForm((current) => ({ ...current, role }))}
            />
            <label className="sr-only" htmlFor="musician-genre">Genre</label>
            <input id="musician-genre" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="genre" placeholder="Genre" value={form.genre} onChange={updateForm} maxLength={32} />
            <label className="sr-only" htmlFor="musician-location">Location</label>
            <input id="musician-location" className="rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="location" placeholder="Location" value={form.location} onChange={updateForm} maxLength={120} />
            <button className="musician-search-submit rounded-xl bg-lime px-5 py-3 text-sm font-bold text-ink transition hover:bg-[#e5ff9a]" type="submit"><Search aria-hidden="true" size={17} />Search</button>
          </form>
        </section>

        {error && <p className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>}
        {!error && !isLoading && musicians.length > 0 && (
          <div className="musician-results-summary" aria-live="polite">
            <span>Made for collaboration</span>
            <span>{musicians.length} {musicians.length === 1 ? "musician" : "musicians"} shown</span>
          </div>
        )}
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
