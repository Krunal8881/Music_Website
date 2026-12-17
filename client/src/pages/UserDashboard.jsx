import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  AudioLines,
  FolderKanban,
  Headphones,
  Mail,
  MessageCircle,
  Music2,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

const EMPTY_DASHBOARD = {
  demos: null,
  projects: null,
  invites: null,
  conversations: null,
};

const DASHBOARD_REQUESTS = [
  ["demos", () => api.get("/demos/mine", { params: { page: 1, limit: 3 } })],
  ["projects", () => api.get("/projects/mine", { params: { page: 1, limit: 3 } })],
  [
    "invites",
    () =>
      api.get("/projects/invites", {
        params: { scope: "received", status: "pending" },
      }),
  ],
  ["conversations", () => api.get("/messages/conversations")],
];

function getErrorMessage(error, resource) {
  return (
    error.response?.data?.message ||
    `Unable to load your ${resource.toLowerCase()}. Please try again later.`
  );
}

function formatUpdatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  return `Updated ${new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(date)}`;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function useCountUp(value, enabled) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setCount(0);
      return undefined;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion || value <= 0) {
      setCount(value);
      return undefined;
    }

    let frameId;
    let startTime;
    const duration = 850;

    function updateCount(timestamp) {
      if (startTime === undefined) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      setCount(Math.round(value * easedProgress));
      if (progress < 1) frameId = window.requestAnimationFrame(updateCount);
    }

    setCount(0);
    frameId = window.requestAnimationFrame(updateCount);
    return () => window.cancelAnimationFrame(frameId);
  }, [enabled, value]);

  return count;
}

function DashboardStat({
  label,
  value,
  detail,
  icon: Icon,
  href,
  loading,
  error,
  accent,
  index,
}) {
  const count = useCountUp(value, !loading && !error);
  const content = (
    <>
      <span className="user-dashboard-stat-icon"><Icon aria-hidden="true" size={18} /></span>
      <span className="user-dashboard-stat-label">{label}</span>
      <span className="user-dashboard-stat-value">
        {loading ? (
          <span className="user-dashboard-skeleton" aria-label="Loading" />
        ) : error ? (
          "—"
        ) : (
          count
        )}
      </span>
      <span className={`user-dashboard-stat-detail${error ? " is-error" : ""}`} title={error || undefined}>
        {loading ? "Loading" : error || detail}
      </span>
    </>
  );

  return href ? (
    <Link
      className={`user-dashboard-stat user-dashboard-stat-${accent}`}
      style={{ "--dashboard-delay": `${index * 90}ms` }}
      to={href}
    >
      {content}
      <ArrowUpRight aria-hidden="true" className="user-dashboard-stat-arrow" size={16} />
    </Link>
  ) : (
    <div className={`user-dashboard-stat user-dashboard-stat-${accent}`}>{content}</div>
  );
}

function DashboardList({
  title,
  link,
  linkLabel,
  items,
  resource,
  loading,
  error,
  emptyTitle,
  emptyText,
  emptyLink,
  emptyLinkLabel,
  emptyLinkState,
  createTitle,
  createText,
  icon: Icon,
}) {
  return (
    <section className="user-dashboard-panel">
      <header className="user-dashboard-panel-heading">
        <div>
          <p className="user-dashboard-eyebrow">{resource}</p>
          <h2>{title}</h2>
        </div>
        <Link className="user-dashboard-panel-link" to={link}>{linkLabel}<ArrowUpRight aria-hidden="true" size={15} /></Link>
      </header>
      <div className="user-dashboard-panel-body">
        {loading ? (
          <div className="user-dashboard-list user-dashboard-list-loading" role="status" aria-label={`Loading ${resource.toLowerCase()}`}>
            {[0, 1, 2].map((item) => (
              <div className="user-dashboard-skeleton-row" key={item}>
                <span className="user-dashboard-skeleton user-dashboard-skeleton-icon" />
                <span className="user-dashboard-skeleton-copy">
                  <i className="user-dashboard-skeleton" />
                  <i className="user-dashboard-skeleton" />
                </span>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="user-dashboard-list-state is-error" role="alert">{error}</div>
        ) : items.length ? (
          <ul className="user-dashboard-list">
            {items.map((item, index) => (
              <li key={item._id}>
                <Link
                  className="user-dashboard-list-item"
                  style={{ "--dashboard-delay": `${index * 80}ms` }}
                  to={item.href}
                >
                  <span className="user-dashboard-list-icon">
                    <Icon aria-hidden="true" className="user-dashboard-row-default-icon" size={17} />
                    <Play aria-hidden="true" className="user-dashboard-row-play-icon" fill="currentColor" size={15} />
                  </span>
                  <span className="user-dashboard-list-copy">
                    <strong>{item.title}</strong>
                    <span className="user-dashboard-list-meta">
                      {item.tags.map((tag) => (
                        <span
                          className={`user-dashboard-pill user-dashboard-pill-${tag.kind}`}
                          data-status={tag.status}
                          key={tag.label}
                        >
                          {tag.label}
                        </span>
                      ))}
                      <span className="user-dashboard-list-date">{item.date}</span>
                    </span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="user-dashboard-list-arrow" size={15} />
                </Link>
              </li>
            ))}
            {items.length < 3 && (
              <li className="user-dashboard-list-cta">
                <Link
                  className="user-dashboard-create-card"
                  state={emptyLinkState}
                  to={emptyLink || link}
                >
                  <span className="user-dashboard-create-card-icon"><Plus aria-hidden="true" size={17} /></span>
                  <span>
                    <strong>{createTitle}</strong>
                    <small>{createText}</small>
                  </span>
                  <ArrowUpRight aria-hidden="true" size={15} />
                </Link>
              </li>
            )}
          </ul>
        ) : (
          <Link
            className="user-dashboard-empty"
            state={emptyLinkState}
            to={emptyLink || link}
          >
            <span className="user-dashboard-empty-icon"><Icon aria-hidden="true" size={19} /></span>
            <strong>{emptyTitle}</strong>
            <span>{emptyText}</span>
            <span className="user-dashboard-empty-link">
              {emptyLinkLabel || linkLabel}<ArrowUpRight aria-hidden="true" size={14} />
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}

export default function UserDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [data, setData] = useState(EMPTY_DASHBOARD);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all(
      DASHBOARD_REQUESTS.map(async ([key, request]) => {
        try {
          const response = await request();
          return { key, data: response.data };
        } catch (error) {
          return { key, error };
        }
      }),
    ).then((results) => {
      if (!active) return;

      const nextData = { ...EMPTY_DASHBOARD };
      const nextErrors = {};
      results.forEach(({ key, data: result, error }) => {
        if (error) {
          const label = {
            demos: "demos",
            projects: "projects",
            invites: "invitations",
            conversations: "conversations",
          }[key];
          nextErrors[key] = getErrorMessage(error, label);
        } else {
          nextData[key] = result;
        }
      });
      setData(nextData);
      setErrors(nextErrors);
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.trim().split(/\s+/)[0] || "musician";
  const demos = data.demos?.items || [];
  const projects = data.projects?.items || [];
  const pendingInvites = data.invites?.invites || [];

  function handleRecordPointerMove(event) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--record-rotate-x", `${-pointerY * 10}deg`);
    event.currentTarget.style.setProperty("--record-rotate-y", `${4 + pointerX * 12}deg`);
  }

  function handleRecordPointerLeave(event) {
    event.currentTarget.style.setProperty("--record-rotate-x", "0deg");
    event.currentTarget.style.setProperty("--record-rotate-y", "4deg");
  }

  return (
    <section className="user-dashboard mx-auto max-w-7xl" aria-labelledby="user-dashboard-title">
      <div className="user-dashboard-hero">
        <div className="user-dashboard-hero-orb user-dashboard-hero-orb-one" aria-hidden="true" />
        <div className="user-dashboard-hero-orb user-dashboard-hero-orb-two" aria-hidden="true" />
        <div className="user-dashboard-hero-copy">
          <p className="user-dashboard-eyebrow"><Sparkles aria-hidden="true" size={14} /> YOUR CREATIVE SPACE</p>
          <h1 id="user-dashboard-title">{getGreeting()}, <span className="user-dashboard-name">{firstName}.</span></h1>
          <p>Pick up where inspiration left off. Your demos, projects, and people are all right here.</p>
          <div className="user-dashboard-hero-actions">
            <Link className="user-dashboard-primary-action" to="/upload" state={{ backgroundLocation: location }}>
              <Plus aria-hidden="true" size={17} /> Share a demo
            </Link>
            <Link className="user-dashboard-secondary-action" to="/projects/new">
              Start a project <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
        <div className="user-dashboard-hero-art" aria-hidden="true">
          <div
            className="user-dashboard-record"
            onPointerLeave={handleRecordPointerLeave}
            onPointerMove={handleRecordPointerMove}
          >
            <div className="user-dashboard-record-label"><AudioLines size={17} /><span>SOUND STAGE</span></div>
            <div className="user-dashboard-record-grooves"><span><Music2 size={26} /></span></div>
            <div className="user-dashboard-wave">
              {[22, 38, 28, 54, 35, 72, 46, 86, 51, 66, 34, 78, 42, 59, 30, 70, 48, 25, 55, 37, 65, 29, 47, 74, 40, 58, 32, 68, 43, 26, 52, 36].map((height, index) => (
                <i key={index} style={{ height: `${height}%`, animationDelay: `${index * -45}ms` }} />
              ))}
            </div>
            <span className="user-dashboard-record-caption">Make it together</span>
          </div>
        </div>
      </div>

      <div className="user-dashboard-stats" aria-label="Your studio at a glance">
        <DashboardStat
          index={0}
          label="My demos"
          value={data.demos?.total ?? 0}
          detail="In your collection"
          icon={AudioLines}
          href="/my-demos"
          loading={isLoading}
          error={errors.demos}
          accent="pink"
        />
        <DashboardStat
          index={1}
          label="Projects"
          value={data.projects?.total ?? 0}
          detail="You started or joined"
          icon={FolderKanban}
          href="/my-projects"
          loading={isLoading}
          error={errors.projects}
          accent="purple"
        />
        <DashboardStat
          index={2}
          label="Invites"
          value={pendingInvites.length}
          detail={pendingInvites.length ? "Waiting for your reply" : "You're all caught up"}
          icon={Mail}
          href="/invites"
          loading={isLoading}
          error={errors.invites}
          accent="blue"
        />
        <DashboardStat
          index={3}
          label="Conversations"
          value={data.conversations?.conversations?.length ?? 0}
          detail="Keep the ideas moving"
          icon={MessageCircle}
          href="/messages"
          loading={isLoading}
          error={errors.conversations}
          accent="teal"
        />
      </div>

      <div className="user-dashboard-content">
        <DashboardList
          title="Latest demos"
          link="/my-demos"
          linkLabel="All demos"
          items={demos.map((demo) => ({
            _id: demo._id,
            href: `/demos/${demo._id}`,
            title: demo.title,
            tags: demo.genres?.slice(0, 2).length
              ? demo.genres.slice(0, 2).map((genre) => ({
                  label: genre,
                  kind: "genre",
                }))
              : [{ label: "Demo", kind: "genre" }],
            date: formatUpdatedAt(demo.createdAt),
          }))}
          resource="YOUR SOUND"
          loading={isLoading}
          error={errors.demos}
          emptyTitle="Your next track starts here."
          emptyText="Share an early idea and invite others into the process."
          emptyLink="/upload"
          emptyLinkLabel="Share a demo"
          emptyLinkState={{ backgroundLocation: location }}
          createTitle="Share a demo"
          createText="Add a new track to your studio"
          icon={Headphones}
        />
        <DashboardList
          title="Projects in motion"
          link="/my-projects"
          linkLabel="All projects"
          items={projects.map((project) => ({
            _id: project._id,
            href: `/projects/${project._id}`,
            title: project.title,
            tags: [{
              label: project.status?.replace("_", " ") || "Project",
              kind: "status",
              status: project.status || "recruiting",
            }],
            date: formatUpdatedAt(project.updatedAt || project.createdAt),
          }))}
          resource="COLLABORATIONS"
          loading={isLoading}
          error={errors.projects}
          emptyTitle="Make your next idea a team effort."
          emptyText="Start a project and find the musicians who can bring it to life."
          emptyLink="/projects/new"
          emptyLinkLabel="Start a project"
          createTitle="Start a new project"
          createText="Find collaborators for your next idea"
          icon={FolderKanban}
        />
      </div>
    </section>
  );
}
