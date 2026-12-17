import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

const sections = [
  {
    id: "users",
    label: "Users",
    description: "Accounts and access",
    icon: UsersRound,
  },
  {
    id: "demos",
    label: "Demos",
    description: "Shared music",
    icon: AudioLines,
  },
  {
    id: "projects",
    label: "Projects",
    description: "Collaborations",
    icon: FolderOpen,
  },
  {
    id: "comments",
    label: "Comments",
    description: "Community feedback",
    icon: MessageCircle,
  },
];

const endpointBySection = {
  users: "/admin/users",
  demos: "/admin/demos",
  projects: "/admin/projects",
  comments: "/admin/comments",
};

const dashboardSection = {
  id: "dashboard",
  label: "Dashboard",
  description: "Platform overview",
  icon: LayoutDashboard,
};

const adminNavigation = [dashboardSection, ...sections];

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "S";
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ActionButton({
  children,
  onClick,
  danger = false,
  disabled = false,
  icon: Icon,
}) {
  return (
    <button
      className={`admin-action-button${danger ? " is-danger" : ""}`}
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon aria-hidden="true" size={15} />}
      <span>{children}</span>
    </button>
  );
}

export default function AdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [section, setSection] = useState("dashboard");
  const [items, setItems] = useState([]);
  const [overview, setOverview] = useState({
    totals: { users: 0, demos: 0, projects: 0, comments: 0 },
    recent: [],
  });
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

  const activeSection =
    section === "dashboard"
      ? dashboardSection
      : sections.find((entry) => entry.id === section) || sections[0];
  const ActiveIcon = activeSection.icon;

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    if (section === "dashboard") {
      Promise.all(
        sections.map(async ({ id }) => {
          const { data } = await api.get(endpointBySection[id], {
            params: { page: 1, limit: 5 },
          });
          return { id, data };
        }),
      )
        .then((results) => {
          if (!active) return;
          const datasets = Object.fromEntries(
            results.map(({ id, data }) => [id, data]),
          );
          const recent = [
            ...(datasets.users?.items || []).map((item) => ({
              id: `user-${item._id}`,
              section: "users",
              label: "New member",
              title: item.name,
              description: item.email,
              createdAt: item.createdAt,
              icon: UsersRound,
            })),
            ...(datasets.demos?.items || []).map((item) => ({
              id: `demo-${item._id}`,
              section: "demos",
              label: "Demo shared",
              title: item.title,
              description: item.owner?.name || "Unknown musician",
              createdAt: item.createdAt,
              icon: AudioLines,
            })),
            ...(datasets.projects?.items || []).map((item) => ({
              id: `project-${item._id}`,
              section: "projects",
              label: "Project created",
              title: item.title,
              description: item.creator?.name || "Unknown musician",
              createdAt: item.createdAt,
              icon: FolderOpen,
            })),
            ...(datasets.comments?.items || []).map((item) => ({
              id: `comment-${item._id}`,
              section: "comments",
              label: "Community comment",
              title: item.body,
              description: item.author?.name || "Unknown user",
              createdAt: item.createdAt,
              icon: MessageCircle,
            })),
          ].sort(
            (left, right) =>
              (Date.parse(right.createdAt) || 0) -
              (Date.parse(left.createdAt) || 0),
          );
          const totals = Object.fromEntries(
            results.map(({ id, data }) => [id, data.total]),
          );
          setOverview({ totals, recent: recent.slice(0, 6) });
          setTotal(Object.values(totals).reduce((sum, count) => sum + count, 0));
          setItems([]);
        })
        .catch((requestError) => {
          if (active) {
            setError(
              requestError.response?.data?.message ||
                "Unable to load the admin dashboard.",
            );
          }
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });

      return () => {
        active = false;
      };
    }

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

  function selectSection(nextSection) {
    setSection(nextSection);
    setPage(1);
    setError("");
    setNotice("");
  }

  async function handleLogout() {
    setError("");
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (logoutError) {
      setError(
        logoutError.response?.data?.message ||
          "Unable to log out. Please try again.",
      );
    }
  }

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
        <article className="admin-record-row admin-record-user" key={item._id}>
          <div className="admin-record-identity">
            <span className="admin-avatar">{getInitials(item.name)}</span>
            <div className="admin-record-copy">
              <strong>{item.name}</strong>
              <span>{item.email}</span>
            </div>
          </div>
          <div className="admin-record-detail">
            <span className="admin-record-label">Musician</span>
            <strong>{item.role}</strong>
            <span>{item.location || "Location not set"}</span>
          </div>
          <div className="admin-record-detail">
            <span className="admin-record-label">Joined</span>
            <strong>{formatDate(item.createdAt)}</strong>
          </div>
          <div className="admin-record-actions">
            <span className={`admin-status${item.isActive ? " is-active" : " is-suspended"}`}>
              <i aria-hidden="true" />
              {item.isAdmin ? "Administrator" : item.isActive ? "Active" : "Suspended"}
            </span>
            {item.isAdmin ? (
              <span className="admin-protected-badge"><ShieldCheck size={14} /> Protected</span>
            ) : (
              <ActionButton
                icon={item.isActive ? Ban : Check}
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
          </div>
        </article>
      );
    }

    if (section === "demos") {
      return (
        <article className="admin-record-row admin-record-content" key={item._id}>
          <span className="admin-record-icon"><AudioLines size={18} /></span>
          <div className="admin-record-copy">
            <strong>{item.title}</strong>
            <span>{item.owner?.name || "Unknown musician"} · {item.owner?.email || "No email"}</span>
            <div className="admin-record-tags">
              {(item.genres || []).length
                ? item.genres.map((genre) => <span key={genre}>{genre}</span>)
                : <span>No genres listed</span>}
            </div>
          </div>
          <ActionButton
            icon={Trash2}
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
        <article className="admin-record-row admin-record-content" key={item._id}>
          <span className="admin-record-icon is-project"><FolderOpen size={18} /></span>
          <div className="admin-record-copy">
            <strong>{item.title}</strong>
            <span>{item.creator?.name || "Unknown musician"} · {item.type}</span>
            <div className="admin-record-tags">
              <span>{item.status}</span>
              {(item.genres || []).map((genre) => <span key={genre}>{genre}</span>)}
            </div>
          </div>
          <ActionButton
            icon={Trash2}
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
      <article className="admin-record-row admin-record-comment" key={item._id}>
        <span className="admin-record-icon is-comment"><MessageCircle size={18} /></span>
        <div className="admin-record-copy">
          <strong className="admin-comment-body">{item.body}</strong>
          <span>{item.author?.name || "Unknown user"} on {item.demo?.title || "a removed demo"}</span>
        </div>
        <ActionButton
          icon={Trash2}
          onClick={() => deleteRecord(item)}
          disabled={busyId === item._id}
          danger
        >
          {busyId === item._id ? "Deleting…" : "Delete"}
        </ActionButton>
      </article>
    );
  }

  function renderDashboard() {
    const metricCards = [
      {
        id: "users",
        label: "Total members",
        note: "Registered on Sound Stage",
        icon: UsersRound,
        accent: "pink",
      },
      {
        id: "demos",
        label: "Shared demos",
        note: "Ideas in the community",
        icon: AudioLines,
        accent: "violet",
      },
      {
        id: "projects",
        label: "Projects",
        note: "Collaborations created",
        icon: FolderOpen,
        accent: "blue",
      },
      {
        id: "comments",
        label: "Comments",
        note: "Community conversations",
        icon: MessageCircle,
        accent: "orange",
      },
    ];
    const totalContent =
      overview.totals.demos + overview.totals.projects + overview.totals.comments;
    const contentMix = [
      { id: "demos", label: "Demos", icon: AudioLines, accent: "pink" },
      { id: "projects", label: "Projects", icon: FolderOpen, accent: "violet" },
      { id: "comments", label: "Comments", icon: MessageCircle, accent: "blue" },
    ];

    return (
      <>
        <section className="admin-page-heading" aria-labelledby="admin-title">
          <div>
            <p className="admin-eyebrow"><span /> PLATFORM OVERVIEW</p>
            <h1 id="admin-title">Your stage, at a glance.</h1>
            <p>Keep an eye on the people and creative work building your community.</p>
          </div>
          <button
            className="admin-refresh-button"
            onClick={() => setRefreshKey((current) => current + 1)}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={16} />
            Refresh data
          </button>
        </section>

        {error && <p className="admin-feedback is-error" role="alert">{error}</p>}

        <section className="admin-stat-grid" aria-label="Platform totals">
          {metricCards.map(({ id, label, note, icon: Icon, accent }) => (
            <button
              className={`admin-stat-card is-${accent}`}
              key={id}
              onClick={() => selectSection(id)}
              type="button"
            >
              <span className="admin-stat-icon"><Icon aria-hidden="true" size={19} /></span>
              <span className="admin-stat-label">{label}</span>
              {isLoading ? (
                <span className="admin-stat-skeleton" aria-label="Loading total" />
              ) : (
                <strong>{overview.totals[id]}</strong>
              )}
              <span className="admin-stat-note">{note}</span>
              <ArrowUpRight aria-hidden="true" className="admin-stat-arrow" size={17} />
            </button>
          ))}
        </section>

        <section className="admin-dashboard-panels" aria-label="Community activity">
          <div className="admin-dashboard-panel admin-recent-panel">
            <header className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">LATEST UPDATES</p>
                <h2>Recent activity</h2>
              </div>
              <span className="admin-live-indicator"><i /> Latest data</span>
            </header>
            {isLoading ? (
              <div className="admin-activity-skeletons" role="status">
                {[0, 1, 2, 3].map((item) => <span key={item} />)}
                <span className="sr-only">Loading recent activity</span>
              </div>
            ) : overview.recent.length ? (
              <div className="admin-activity-list">
                {overview.recent.map(({ id, section: targetSection, label, title, description, createdAt, icon: Icon }) => (
                  <button
                    className="admin-activity-row"
                    key={id}
                    onClick={() => selectSection(targetSection)}
                    type="button"
                  >
                    <span className={`admin-activity-icon is-${targetSection}`}>
                      <Icon aria-hidden="true" size={17} />
                    </span>
                    <span className="admin-activity-copy">
                      <small>{label}</small>
                      <strong>{title || "Untitled comment"}</strong>
                      <span>{description}</span>
                    </span>
                    <time>{formatDate(createdAt)}</time>
                    <ArrowRight aria-hidden="true" size={15} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="admin-dashboard-empty">
                <AudioLines aria-hidden="true" size={22} />
                <strong>No activity yet</strong>
                <span>New members and creative work will show up here.</span>
              </div>
            )}
          </div>

          <div className="admin-dashboard-panel admin-mix-panel">
            <header className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">COMMUNITY PULSE</p>
                <h2>Content mix</h2>
              </div>
              <span className="admin-mix-total">{totalContent}</span>
            </header>
            <p className="admin-panel-intro">A snapshot of what members are creating.</p>
            <div className="admin-mix-list">
              {contentMix.map(({ id, label, icon: Icon, accent }) => {
                const count = overview.totals[id];
                const percent = totalContent ? Math.round((count / totalContent) * 100) : 0;
                return (
                  <button
                    className={`admin-mix-item is-${accent}`}
                    key={id}
                    onClick={() => selectSection(id)}
                    type="button"
                  >
                    <span className="admin-mix-label">
                      <span><Icon aria-hidden="true" size={16} /> {label}</span>
                      <strong>{count}</strong>
                    </span>
                    <span className="admin-mix-track">
                      <i style={{ width: `${percent}%` }} />
                    </span>
                    <small>{percent}% of shared activity</small>
                  </button>
                );
              })}
            </div>
            <div className="admin-dashboard-shortcut">
              <span className="admin-shortcut-icon"><ShieldCheck aria-hidden="true" size={18} /></span>
              <span>
                <strong>Platform controls</strong>
                <small>Manage access and community content.</small>
              </span>
              <button onClick={() => selectSection("users")} type="button">
                Open <ArrowRight aria-hidden="true" size={14} />
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <div className="admin-console">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/dashboard">
          <span className="admin-brand-mark"><AudioLines aria-hidden="true" size={21} /></span>
          <span>
            <strong>Sound Stage</strong>
            <small>ADMIN CONTROL ROOM</small>
          </span>
        </Link>

        <p className="admin-nav-caption">Workspace</p>
        <nav className="admin-section-nav" aria-label="Admin sections">
          {adminNavigation.map(({ id, label, description, icon: Icon }) => (
            <button
              aria-current={section === id ? "page" : undefined}
              className={`admin-section-link${section === id ? " is-active" : ""}`}
              key={id}
              onClick={() => selectSection(id)}
              title={label}
              type="button"
            >
              <span className="admin-section-icon"><Icon aria-hidden="true" size={18} /></span>
              <span className="admin-section-copy">
                <strong>{label}</strong>
                <small>{description}</small>
              </span>
              <ArrowRight aria-hidden="true" className="admin-section-arrow" size={15} />
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-note">
          <span className="admin-sidebar-note-icon"><ShieldCheck size={18} /></span>
          <strong>Administrator access</strong>
          <p>Changes here affect the whole Sound Stage community.</p>
        </div>

        <div className="admin-sidebar-account">
          <span className="admin-account-avatar">{getInitials(user.name)}</span>
          <span>
            <strong>{user.name}</strong>
            <small>Administrator</small>
          </span>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <p><span>Sound Stage</span><i>/</i> Admin<i>/</i> {activeSection.label}</p>
          <div className="admin-topbar-actions">
            <Link className="admin-return-link" to="/dashboard">
              Return to studio <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <span className="admin-topbar-account">
              <span>{getInitials(user.name)}</span>
              <strong>{user.name}</strong>
            </span>
            <button
              className="admin-logout-button"
              onClick={handleLogout}
              type="button"
            >
              <LogOut aria-hidden="true" size={15} />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <div className="admin-main">
          {section === "dashboard" ? renderDashboard() : (
            <section className="admin-management-panel" aria-labelledby="admin-section-title">
            <header className="admin-management-heading">
              <div className="admin-management-title">
                <span className="admin-management-icon"><ActiveIcon aria-hidden="true" size={19} /></span>
                <div>
                  <p className="admin-eyebrow">CONTROL ROOM / {activeSection.label.toUpperCase()}</p>
                  <h2 id="admin-section-title">{activeSection.label}</h2>
                  <p>{activeSection.description} across your community.</p>
                </div>
              </div>
              <div className="admin-total">
                <strong>{total}</strong>
                <span>Total {activeSection.label.toLowerCase()}</span>
              </div>
            </header>

            <div className="admin-tools">
              <div>
                <h3>{section === "users" ? "Community members" : `All ${activeSection.label.toLowerCase()}`}</h3>
                <p>
                  {items.length ? `Showing ${items.length} of ${total}` : "Review and manage records"}
                </p>
              </div>
              {section === "users" && (
                <form className="admin-search" onSubmit={applySearch}>
                  <label className="sr-only" htmlFor="admin-user-search">Search users</label>
                  <Search aria-hidden="true" size={17} />
                  <input
                    id="admin-user-search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    maxLength={80}
                    placeholder="Search name or email"
                  />
                  {search && (
                    <button
                      aria-label="Clear user search"
                      onClick={() => {
                        setSearch("");
                        setAppliedSearch("");
                        setPage(1);
                      }}
                      type="button"
                    >
                      ×
                    </button>
                  )}
                  <button className="admin-search-submit" type="submit">Search</button>
                </form>
              )}
            </div>

            {error && <p className="admin-feedback is-error" role="alert">{error}</p>}
            {notice && <p className="admin-feedback is-success" role="status">{notice}</p>}

            <div
              aria-label={`${activeSection.label} records`}
              aria-live="polite"
              className={`admin-record-list${isLoading ? " is-loading" : ""}`}
              tabIndex={0}
            >
              {isLoading ? (
                <div className="admin-loading-state" role="status">
                  <span className="admin-loader" />
                  <span>Loading {activeSection.label.toLowerCase()}…</span>
                </div>
              ) : items.length ? (
                items.map(renderItem)
              ) : (
                <div className="admin-empty-state">
                  <span className="admin-empty-icon"><ActiveIcon aria-hidden="true" size={22} /></span>
                  <strong>{error ? "Records could not be loaded" : `No ${activeSection.label.toLowerCase()} found`}</strong>
                  <p>{error ? "Check your connection and try again." : "Try another search or check back later."}</p>
                  {section === "users" && appliedSearch && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setAppliedSearch("");
                        setPage(1);
                      }}
                      type="button"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <nav className="admin-pagination" aria-label="Admin pages">
                <span>Page <strong>{page}</strong> of {totalPages}</span>
                <div>
                  <button
                    aria-label="Previous page"
                    disabled={page === 1 || isLoading}
                    onClick={() => setPage((current) => current - 1)}
                    type="button"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <button
                    aria-label="Next page"
                    disabled={page >= totalPages || isLoading}
                    onClick={() => setPage((current) => current + 1)}
                    type="button"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </nav>
            )}
            </section>
          )}

          <footer className="admin-footer-note">
            <ShieldCheck aria-hidden="true" size={15} />
            <span>Administrative actions are protected and recorded by Sound Stage.</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
