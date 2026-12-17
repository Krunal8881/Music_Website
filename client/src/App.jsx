import { useEffect, useId, useRef, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  ArrowUpRight,
  AudioLines,
  ChevronDown,
  FolderPlus,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic2,
  Plus,
  UsersRound,
  X,
} from "lucide-react";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthLink } from "./components/AuthForm.jsx";
import BrandLogo from "./components/BrandLogo.jsx";
import MusicPageDecor from "./components/MusicPageDecor.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import DemoDetailsPage from "./pages/DemoDetailsPage.jsx";
import ExploreDemosPage from "./pages/ExploreDemosPage.jsx";
import CreateProjectPage from "./pages/CreateProjectPage.jsx";
import InvitesPage from "./pages/InvitesPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MessagesPage from "./pages/MessagesPage.jsx";
import MyDemosPage from "./pages/MyDemosPage.jsx";
import MusicianProfilePage from "./pages/MusicianProfilePage.jsx";
import MusicianSearchPage from "./pages/MusicianSearchPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ProjectDetailsPage from "./pages/ProjectDetailsPage.jsx";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import UploadDemoPage from "./pages/UploadDemoPage.jsx";
import UserDashboard from "./pages/UserDashboard.jsx";

const LANDING_REVEAL_SELECTOR = "[data-scroll-reveal]";
const WORKSPACE_REVEAL_SELECTOR = [
  ".workspace-page section",
  ".workspace-page article",
  ".workspace-page .workspace-guide",
  ".workspace-page .workspace-guide-card",
  ".workspace-page [class*='grid'] > *",
].join(", ");
const STAGGER_REVEAL_SELECTOR = [
  ".landing-feature-grid > *",
  ".landing-process-grid > *",
  ".landing-faq-list > *",
  ".workspace-page [class*='grid'] > *",
].join(", ");

function useReplayableScrollReveals(containerRef, selector, routeKey = "") {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const observedTargets = new WeakSet();
    const revealTarget = (target, observer) => {
      if (observedTargets.has(target)) return;
      observedTargets.add(target);
      target.setAttribute("data-scroll-reveal", "");
      target.setAttribute("data-scroll-visible", "false");

      if (target.matches(STAGGER_REVEAL_SELECTOR)) {
        const index = Array.prototype.indexOf.call(
          target.parentElement.children,
          target,
        );
        target.style.setProperty(
          "--scroll-reveal-delay",
          `${Math.min(index, 6) * 100}ms`,
        );
      }
      observer?.observe(target);
    };

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const supportsIntersectionObserver = "IntersectionObserver" in window;
    const revealAll = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(selector)) {
        node.setAttribute("data-scroll-visible", "true");
      }
      node.querySelectorAll(selector).forEach((target) => {
        target.setAttribute("data-scroll-visible", "true");
      });
    };

    const observer =
      !reducedMotion && supportsIntersectionObserver
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                entry.target.setAttribute(
                  "data-scroll-visible",
                  String(entry.isIntersecting),
                );
              });
            },
            { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
          )
        : null;

    const collectTargets = (node) => {
      if (node.nodeType !== 1) return;
      if (node.matches(selector)) revealTarget(node, observer);
      node.querySelectorAll(selector).forEach((target) => {
        revealTarget(target, observer);
      });
    };

    if (observer) {
      collectTargets(container);
    } else {
      revealAll(container);
    }

    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (observer) collectTargets(node);
          else revealAll(node);
        });
      });
    });
    mutations.observe(container, { childList: true, subtree: true });

    return () => {
      observer?.disconnect();
      mutations.disconnect();
    };
  }, [containerRef, selector, routeKey]);
}

const workspaceLinks = [
  { label: "Overview", to: "/overview", icon: Headphones },
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { label: "Explore demos", to: "/demos", icon: AudioLines },
  { label: "My demos", to: "/my-demos", icon: AudioLines },
  { label: "Find musicians", to: "/musicians", icon: UsersRound },
  { label: "Projects", to: "/projects", icon: Headphones },
  { label: "My projects", to: "/my-projects", icon: UsersRound },
  { label: "Invites", to: "/invites", icon: AudioLines },
  { label: "Messages", to: "/messages", icon: Headphones },
];

function WorkspaceNav({ user, mobile = false, onNavigate }) {
  return (
    <nav
      className={
        mobile
          ? "grid grid-cols-2 gap-2"
          : "workspace-nav flex min-w-0 items-center gap-1 overflow-x-auto"
      }
      aria-label="Workspace navigation"
    >
      {workspaceLinks.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          className={({ isActive }) =>
            `workspace-nav-link inline-flex items-center gap-2 font-semibold transition ${
              mobile ? "w-full px-3 py-3 text-sm" : "shrink-0 px-3 py-2 text-xs sm:px-3.5 sm:text-sm"
            } ${
              isActive
                ? "bg-[#7aa5ff]/15 text-[#7aa5ff]"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`
          }
          end={end}
          key={to}
          onClick={onNavigate}
          to={to}
        >
          <Icon size={16} strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      ))}
      {user?.isAdmin && (
        <NavLink
          className={({ isActive }) =>
            `workspace-nav-link inline-flex items-center gap-2 font-semibold transition ${
              mobile ? "w-full px-3 py-3 text-sm" : "shrink-0 px-3 py-2 text-xs sm:px-3.5 sm:text-sm"
            } ${
              isActive
                ? "bg-[#7aa5ff]/15 text-[#7aa5ff]"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`
          }
          onClick={onNavigate}
          to="/admin"
        >
          <UsersRound size={16} strokeWidth={1.8} />
          <span>Admin</span>
        </NavLink>
      )}
    </nav>
  );
}

function CreateMenu({ location, mobile = false, onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!wrapperRef.current?.contains(event.target)) setIsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function openMenuAndFocusFirstItem() {
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      menuRef.current?.querySelector("a")?.focus();
    });
  }

  function closeMenu() {
    setIsOpen(false);
    onNavigate?.();
  }

  function handleMenuKeyDown(event) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') || []);
    if (!items.length) return;

    event.preventDefault();
    const currentIndex = items.indexOf(document.activeElement);
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : (currentIndex + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
            items.length;
    items[nextIndex].focus();
  }

  return (
    <div
      className={`workspace-create-menu${mobile ? " is-mobile" : ""}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      ref={wrapperRef}
    >
      <button
        aria-controls={menuId}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="workspace-create-menu-trigger"
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !isOpen) {
            event.preventDefault();
            openMenuAndFocusFirstItem();
          }
        }}
        ref={triggerRef}
        type="button"
      >
        <Plus aria-hidden="true" size={16} />
        <span>Create new</span>
        <ChevronDown
          aria-hidden="true"
          className={isOpen ? "is-open" : ""}
          size={15}
        />
      </button>
      {isOpen && (
        <div
          className="workspace-create-menu-items"
          id={menuId}
          onKeyDown={handleMenuKeyDown}
          ref={menuRef}
          role="menu"
        >
          <p className="workspace-create-menu-label">CREATE SOMETHING</p>
          <Link
            onClick={closeMenu}
            role="menuitem"
            state={{ backgroundLocation: location }}
            to="/upload"
          >
            <AudioLines aria-hidden="true" size={17} />
            <span>
              <strong>Share a demo</strong>
              <small>Upload a track or work in progress</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
          <Link
            onClick={closeMenu}
            role="menuitem"
            to="/projects/new"
          >
            <FolderPlus aria-hidden="true" size={17} />
            <span>
              <strong>Start a project</strong>
              <small>Bring musicians together</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}

function WorkspaceShell({ children }) {
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname === "/admin";
  const workspacePageRef = useRef(null);
  useReplayableScrollReveals(
    workspacePageRef,
    WORKSPACE_REVEAL_SELECTOR,
    location.pathname,
  );

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      setLogoutError(
        error.response?.data?.message || "Unable to log out. Please try again.",
      );
    }
  }

  return (
    <div className={`workspace min-h-screen bg-[#080d2a] ${
      location.pathname === "/dashboard" ? "workspace-dashboard-mode" : ""
    } ${isAdminRoute ? "workspace-admin-mode" : ""}`}>
      <header className="workspace-shell-header sticky top-0 z-30 border-b border-white/10 bg-[#0d1435]/95 backdrop-blur">
        <div className="mx-auto flex min-h-[64px] max-w-[1800px] items-center justify-between gap-3 px-4 sm:min-h-[76px] sm:gap-4 sm:px-7 lg:px-10">
          <Link to="/" className="shrink-0" aria-label="Sound Stage home">
            <BrandLogo />
          </Link>
          <div className="hidden min-w-0 flex-1 justify-center 2xl:flex">
            <WorkspaceNav user={user} />
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {user ? (
              <div className="hidden 2xl:block">
                <CreateMenu location={location} />
              </div>
            ) : (
              <AuthLink
                to="/register"
                className="hidden items-center gap-2 bg-[#ff6548] px-4 py-2.5 text-xs font-black text-[#080d2a] transition hover:bg-white sm:inline-flex"
              >
                <span>Join now</span>
                <ArrowUpRight size={15} />
              </AuthLink>
            )}
            {user && (
              <button
                aria-label="Log out"
                className="hidden size-10 place-items-center text-white/60 transition hover:bg-white/5 hover:text-[#ff6548] sm:grid"
                onClick={handleLogout}
                title="Log out"
                type="button"
              >
                <LogOut size={18} />
              </button>
            )}
            {user ? (
              <Link
                to="/profile"
                className="grid size-10 place-items-center bg-[#ff6548] text-sm font-black text-[#080d2a]"
                aria-label="Open your profile"
              >
                {user.name?.slice(0, 1).toUpperCase() || "→"}
              </Link>
            ) : (
              <AuthLink
                to="/login"
                className="grid size-10 place-items-center bg-[#ff6548] text-sm font-black text-[#080d2a]"
                aria-label="Log in"
              >
                →
              </AuthLink>
            )}
            <button
              aria-controls="workspace-mobile-navigation"
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
              className="grid size-10 place-items-center text-white/75 transition hover:bg-white/5 hover:text-white 2xl:hidden"
              onClick={() => setMobileNavOpen((open) => !open)}
              type="button"
            >
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <div
          className={`border-t border-white/[0.06] px-3 py-3 2xl:hidden ${
            mobileNavOpen ? "block" : "hidden"
          }`}
          id="workspace-mobile-navigation"
        >
          <WorkspaceNav
            mobile
            onNavigate={() => setMobileNavOpen(false)}
            user={user}
          />
          {user && (
            <>
              <CreateMenu
                location={location}
                mobile
                onNavigate={() => setMobileNavOpen(false)}
              />
              <button
                className="mt-2 inline-flex w-full items-center gap-2 px-3 py-3 text-left text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-[#ff6548] sm:hidden"
                onClick={handleLogout}
                type="button"
              >
                <LogOut size={16} strokeWidth={1.8} />
                <span>Log out</span>
              </button>
            </>
          )}
        </div>
      </header>
      <main
        ref={workspacePageRef}
        className={`workspace-page mx-auto max-w-[1600px] px-3 py-5 sm:px-6 sm:py-7 lg:px-10 lg:py-9 ${
          location.pathname === "/profile" || location.pathname.startsWith("/demos/")
            ? "workspace-page-custom-motif"
            : ""
        }`}
      >
        <MusicPageDecor />
        {logoutError && <p className="mb-4 border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200" role="alert">{logoutError}</p>}
        {children || <Outlet />}
      </main>
    </div>
  );
}

function WorkspaceOverview() {
  const { user } = useAuth();
  const location = useLocation();
  const actions = [
    {
      title: "Explore demos",
      detail:
        "Listen to unfinished ideas from independent musicians. Find a sound that inspires you, share thoughtful feedback, or discover a track that could spark your next collaboration.",
      to: "/demos",
      icon: AudioLines,
      tone: "bg-[#edf3de]",
    },
    {
      title: "Find a collaborator",
      detail:
        "Search by instrument, role, genre, location, or skill. Explore musician profiles and demos to find someone whose sound and creative goals fit your idea.",
      to: "/musicians",
      icon: UsersRound,
      tone: "bg-[#e9eef8]",
    },
    {
      title: "Start a project",
      detail:
        "Turn a loose idea into a clear brief. Describe the sound you are aiming for, add the roles you need, and invite musicians to build it with you.",
      to: "/projects/new",
      icon: Headphones,
      tone: "bg-[#f5eadc]",
    },
    {
      title: "Messages",
      detail:
        "Keep ideas moving in one-to-one conversations. Share context, talk through feedback, and agree on a clear next step with your collaborators.",
      to: "/messages",
      icon: UsersRound,
      tone: "bg-[#f1e8f4]",
    },
  ];

  return (
    <section className="workspace-overview mx-auto max-w-7xl">
      <div className="workspace-overview-hero relative overflow-hidden rounded-[1.75rem] bg-[#202a20] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="workspace-orbit absolute -right-10 -top-20 size-72 rounded-full border-[48px] border-white/[0.04]" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d9f99d]">
            Your creative workspace
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back, {user?.name?.split(" ")[0] || "musician"}.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">
            Move from a first spark to a shared track in one place. Post a rough
            demo, explore projects that need your skills, find musicians by
            genre and location, or message someone to shape an idea together.
            Your uploads, invitations, and conversations stay easy to find as
            the work develops.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/upload"
              state={{ backgroundLocation: location }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#d9f99d] px-4 py-2.5 text-sm font-semibold text-[#20231c] transition hover:bg-[#c6ed75]"
            >
              Upload a demo <ArrowUpRight size={16} />
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center rounded-xl border border-white/20 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Browse projects
            </Link>
          </div>
        </div>
      </div>

      <div className="mb-4 mt-9 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#718c08]">
            Make a move
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#20231c]">
            Your next step
          </h2>
          <p className="mt-1 text-sm leading-6 text-[#72766b]">
            Choose the action that best fits where your music is today.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-[#5b7600] hover:underline"
          to="/profile"
        >
          Complete your profile
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {actions.map(({ title, detail, to, icon: Icon, tone }) => (
          <Link
            className="workspace-action-card group rounded-2xl border border-[#e5e8df] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c5d89a] hover:shadow-lg"
            key={to}
            to={to}
          >
            <span
              className={`workspace-action-icon grid size-11 place-items-center rounded-xl ${tone} text-[#4e650d]`}
            >
              <Icon size={20} />
            </span>
            <h3 className="mt-5 flex items-center justify-between font-semibold text-[#20231c]">
              {title}
              <ArrowUpRight
                className="text-[#8b9082] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#5b7600]"
                size={17}
              />
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#72766b]">{detail}</p>
          </Link>
        ))}
      </div>

      <section className="workspace-guide" aria-labelledby="workspace-guide-title">
        <div className="workspace-guide-heading">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#718c08]">
              A good first session
            </p>
            <h2 id="workspace-guide-title">Get your idea moving.</h2>
          </div>
          <p>
            You don’t need a polished track to invite the right people in. Start
            with a rough recording and a little context, then build toward a
            finished collaboration at your own pace.
          </p>
        </div>
        <div className="workspace-guide-grid">
          {[
            {
              title: "Show what you bring",
              text: "Add the roles, genres, skills, and location you want people to notice. A complete profile helps collaborators understand your sound and see where you could fit.",
              icon: Mic2,
              to: "/profile",
              label: "Complete your profile",
            },
            {
              title: "Share a starting point",
              text: "Upload an early demo or rough recording, then describe the sound, feedback, or collaborators you are looking for. A clear starting point makes it easier for others to respond.",
              icon: AudioLines,
              to: "/upload",
              label: "Share a demo",
            },
            {
              title: "Reach out intentionally",
              text: "Browse musician profiles and active projects for a good creative fit. Send a personal message or invitation that explains what you like and how you would like to work together.",
              icon: UsersRound,
              to: "/musicians",
              label: "Find musicians",
            },
          ].map(({ title, text, icon: Icon, to, label }, index) => (
            <Link
              className="workspace-guide-card"
              key={title}
              state={to === "/upload" ? { backgroundLocation: location } : undefined}
              to={to}
            >
              <span className="workspace-guide-step">0{index + 1}</span>
              <span className="workspace-guide-icon">
                <Icon size={19} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="workspace-guide-link">
                {label}
                <ArrowUpRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </section>
  );
}

function HomePage({ redirectAuthenticated = true }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-ink text-sm text-white/60">
        Checking your session…
      </main>
    );
  }

  if (user && redirectAuthenticated) return <Navigate to="/dashboard" replace />;

  return <LandingPage />;
}

function LandingPage() {
  const { user } = useAuth();
  const landingRef = useRef(null);
  useReplayableScrollReveals(landingRef, LANDING_REVEAL_SELECTOR);

  return (
    <main ref={landingRef} className="landing-page min-h-screen overflow-hidden bg-[#080d2a] text-white">
      <header className="landing-header mx-auto flex max-w-[1380px] items-center justify-between px-5 py-6 sm:px-8 lg:px-12">
        <Link to="/" className="landing-brand-link flex items-center gap-2.5" aria-label="Sound Stage home">
          <BrandLogo />
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-8">
          <Link className="hidden text-white/75 transition hover:text-[#ff6548] sm:inline-flex" to="/musicians">Musicians</Link>
          <Link className="hidden text-white/75 transition hover:text-[#ff6548] sm:inline-flex" to="/projects">Projects</Link>
          {user ? (
            <>
              {user.isAdmin && <Link className="hidden text-[#ff6548] sm:inline-flex" to="/admin">Admin</Link>}
              <Link className="hidden text-white/75 transition hover:text-[#ff6548] sm:inline-flex" to="/messages">Messages</Link>
              <Link className="rounded-none border border-white/35 px-5 py-3 font-bold transition hover:border-[#ff6548] hover:text-[#ff6548]" to="/profile">Your profile</Link>
            </>
          ) : (
            <>
              <AuthLink className="landing-login-link text-white/75 transition hover:text-[#ff6548]" to="/login">Log in</AuthLink>
              <AuthLink className="rounded-none bg-[#ff6548] px-5 py-3 font-black text-[#080d2a] transition hover:bg-white" to="/register">Join now</AuthLink>
            </>
          )}
        </nav>
      </header>

      <section className="landing-hero relative mx-auto grid max-w-[1380px] items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-12 lg:py-24">
        <div className="landing-hero-ambient" aria-hidden="true">
          <AudioLines className="landing-ambient-icon landing-ambient-wave" strokeWidth={1.2} />
          <Mic2 className="landing-ambient-icon landing-ambient-mic" strokeWidth={1.2} />
          <Headphones className="landing-ambient-icon landing-ambient-headphones" strokeWidth={1.2} />
        </div>
        <div className="landing-hero-copy relative z-10">
          <p className="landing-eyebrow">A creative space for independent musicians</p>
          <h1>Make music<br />better, <span>together.</span></h1>
          <p className="landing-hero-description">
            Share a work in progress, meet the right collaborators, and turn a good idea into something real.
          </p>
          <div className="landing-hero-actions">
            <AuthLink to="/register" className="landing-primary-action">Create your free account <ArrowUpRight size={17} /></AuthLink>
            <Link to="/demos" className="landing-secondary-action"><Headphones size={17} /> Explore demos</Link>
          </div>
          <p className="landing-hero-note">For artists, producers, songwriters, and everyone in between.</p>
        </div>

        <div className="landing-studio-card" aria-label="A music collaboration workspace">
          <div className="landing-studio-orbit" aria-hidden="true">
            <span />
          </div>
          <div className="landing-studio-card-header">
            <span className="landing-studio-mark"><AudioLines size={18} /></span>
            <span>THE CREATIVE PROCESS</span>
            <span className="landing-studio-live"><i /> OPEN</span>
          </div>
          <div className="landing-studio-copy">
            <p>Every great track starts somewhere.</p>
            <h2>Start with an idea.<br /><span>Find your sound.</span></h2>
          </div>
          <div className="landing-studio-wave" aria-hidden="true">
            {[22, 38, 28, 54, 35, 72, 46, 86, 51, 66, 34, 78, 42, 59, 30, 70, 48, 25, 55, 37, 65, 29, 47, 74, 40, 58, 32, 68, 43, 26, 52, 36].map((height, index) => (
              <span key={index} style={{ height: `${height}%`, "--bar-delay": `${index * -35}ms` }} />
            ))}
          </div>
          <div className="landing-studio-steps">
            <span><b>01</b> Share a demo</span>
            <span><b>02</b> Meet your people</span>
            <span><b>03</b> Make it together</span>
          </div>
        </div>
        <div className="landing-hero-wave" aria-hidden="true">
          <svg viewBox="0 0 1440 96" preserveAspectRatio="none">
            <path className="landing-hero-wave-back" d="M0 42C180 8 360 78 540 48S900 12 1080 46s270-14 360-10v60H0Z" />
            <path className="landing-hero-wave-front" d="M0 58c160-34 330 24 500 14s310-52 480-18 300 30 460-2v44H0Z" />
          </svg>
          <AudioLines className="landing-hero-wave-mark" strokeWidth={1.5} />
        </div>
      </section>

      <section className="landing-features mx-auto max-w-[1380px] px-5 pb-20 sm:px-8 lg:px-12 lg:pb-28">
        <div className="landing-features-heading" data-scroll-reveal>
          <div>
            <p className="landing-eyebrow">Everything starts with a connection</p>
            <h2>From first idea<br className="sm:hidden" /> to finished track.</h2>
          </div>
          <Link className="landing-features-link" to="/projects">Explore projects <ArrowUpRight size={16} /></Link>
        </div>
        <div className="landing-feature-grid">
          {[
            { title: "Share your sound", text: "Upload a demo and get thoughtful feedback on your next idea.", icon: AudioLines, link: "/demos", label: "Explore demos" },
            { title: "Find collaborators", text: "Discover musicians who fit your style, skills, and goals.", icon: UsersRound, link: "/musicians", label: "Browse musicians" },
            { title: "Build something together", text: "Bring your team into a project and make progress together.", icon: Headphones, link: "/projects", label: "View projects" },
          ].map(({ title, text, icon: Icon, link, label }, index) => (
            <article className="landing-feature-card" data-scroll-reveal key={title}>
              <span className="landing-feature-icon"><Icon size={20} strokeWidth={1.8} /></span>
              <span className="landing-feature-number">0{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              <Link to={link}>{label} <ArrowUpRight size={16} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-process mx-auto max-w-[1380px] px-5 pb-20 sm:px-8 lg:px-12 lg:pb-28">
        <div className="landing-process-heading" data-scroll-reveal>
          <div>
            <p className="landing-eyebrow">Good things grow together</p>
            <h2>A simple path from idea to collaboration.</h2>
          </div>
          <p>Bring what you have, find people who understand the direction, and keep the next steps moving.</p>
        </div>
        <div className="landing-process-grid">
          {[
            {
              title: "Start with what you have",
              text: "Share a rough demo or outline a project. It doesn't need to be finished to start a conversation.",
              icon: AudioLines,
              to: "/register",
              label: "Share your first idea",
            },
            {
              title: "Find your people",
              text: "Explore musicians by role, genre, location, and the skills your idea needs.",
              icon: UsersRound,
              to: "/musicians",
              label: "Browse musicians",
            },
            {
              title: "Keep the work moving",
              text: "Invite collaborators, exchange messages, and keep project details easy to find.",
              icon: Headphones,
              to: "/projects",
              label: "Explore projects",
            },
          ].map(({ title, text, icon: Icon, to, label }, index) => {
            const StepLink = to === "/register" ? AuthLink : Link;
            return (
              <StepLink className="landing-process-card" data-scroll-reveal key={title} to={to}>
                <span className="landing-process-step">0{index + 1}</span>
                <Icon size={21} strokeWidth={1.8} />
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="landing-process-link">{label}<ArrowUpRight size={16} /></span>
              </StepLink>
            );
          })}
        </div>
      </section>

      <section className="landing-faq mx-auto max-w-[1380px] px-5 pb-20 sm:px-8 lg:px-12 lg:pb-24" aria-labelledby="landing-faq-title">
        <div className="landing-faq-heading" data-scroll-reveal>
          <p className="landing-eyebrow">A few things to know</p>
          <h2 id="landing-faq-title">A clearer start for your next collaboration.</h2>
          <p>Whether you have a finished track or a first idea, here’s how Sound Stage can help you take the next step.</p>
        </div>
        <div className="landing-faq-list">
          <details className="landing-faq-item" data-scroll-reveal>
            <summary>
              <span>Does my demo need to be finished?</span>
              <span className="landing-faq-toggle" aria-hidden="true">+</span>
            </summary>
            <p className="landing-faq-answer">Not at all. Share an early draft or work in progress, then add a note about the feedback, sound, or collaborators you’re looking for.</p>
          </details>
          <details className="landing-faq-item" data-scroll-reveal>
            <summary>
              <span>Can I explore before I create an account?</span>
              <span className="landing-faq-toggle" aria-hidden="true">+</span>
            </summary>
            <p className="landing-faq-answer">Yes. Browse public demos, musician profiles, and projects first. Create an account when you’re ready to upload, start a project, or message someone.</p>
          </details>
          <details className="landing-faq-item" data-scroll-reveal>
            <summary>
              <span>How do I find and invite a collaborator?</span>
              <span className="landing-faq-toggle" aria-hidden="true">+</span>
            </summary>
            <p className="landing-faq-answer">Search musicians by role, genre, location, or skills. From a project, you can invite someone with a personal note about the part they could play.</p>
          </details>
          <details className="landing-faq-item" data-scroll-reveal>
            <summary>
              <span>What should I include in a project brief?</span>
              <span className="landing-faq-toggle" aria-hidden="true">+</span>
            </summary>
            <p className="landing-faq-answer">Describe the idea, the style you’re aiming for, and the roles you need. A clear brief helps musicians decide whether the project fits their sound and availability.</p>
          </details>
        </div>
      </section>

      <section className="landing-cta-wrap mx-auto max-w-[1380px] px-5 pb-16 sm:px-8 lg:px-12 lg:pb-24">
        <div className="landing-cta" data-scroll-reveal>
          <p className="landing-eyebrow">Your next idea can start here</p>
          <h2>Make room for the right collaboration.</h2>
          <p>Build a profile, share a demo, or simply listen around. Start wherever you are and take the next step when it feels right.</p>
          <div className="landing-hero-actions">
            <AuthLink to="/register" className="landing-primary-action">Create your free account <ArrowUpRight size={17} /></AuthLink>
            <Link to="/demos" className="landing-secondary-action"><Headphones size={17} /> Listen to demos</Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <div className="landing-footer-brand" data-scroll-reveal>
            <Link to="/" aria-label="Sound Stage home"><BrandLogo /></Link>
            <p>A creative home for independent musicians to share early ideas, find collaborators, and keep projects moving.</p>
          </div>
          <nav className="landing-footer-group" data-scroll-reveal aria-label="Explore Sound Stage">
            <h2>Explore</h2>
            <Link to="/demos">Listen to demos</Link>
            <Link to="/musicians">Find musicians</Link>
            <Link to="/projects">Explore projects</Link>
          </nav>
          <nav className="landing-footer-group" data-scroll-reveal aria-label="Get started">
            <h2>Get started</h2>
            <AuthLink to="/register">Create an account</AuthLink>
            <AuthLink to="/login">Log in</AuthLink>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <p>© {new Date().getFullYear()} Sound Stage</p>
          <p>For the songs still taking shape.</p>
        </div>
      </footer>
    </main>
  );
}

function PlaceholderPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-ink px-6 text-center text-white">
      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-lime">Sound Stage</p>
        <h1 className="mt-4 text-3xl font-semibold">This page is coming together.</h1>
        <Link to="/" className="mt-6 inline-block text-sm text-white/60 underline underline-offset-4 hover:text-white">Back home</Link>
      </div>
    </main>
  );
}

export default function App() {
  const { authError } = useAuth();
  const location = useLocation();
  const isAuthRoute = location.pathname === "/login" || location.pathname === "/register";
  const isUploadModal = location.pathname === "/upload" && Boolean(location.state?.backgroundLocation);
  const backgroundLocation = location.state?.backgroundLocation || (
    isAuthRoute
      ? { ...location, pathname: "/", search: "", hash: "", state: null }
      : null
  );

  return (
    <>
      {authError && (
        <div className="fixed inset-x-0 top-0 z-50 bg-red-950 px-4 py-2 text-center text-sm text-red-100" role="alert">
          {authError}
        </div>
      )}
      <Routes location={backgroundLocation || location}>
        <Route path="/" element={<HomePage redirectAuthenticated={!isAuthRoute} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<WorkspaceShell />}>
          <Route path="/overview" element={<ProtectedRoute><WorkspaceOverview /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
          <Route path="/demos" element={<ExploreDemosPage />} />
          <Route path="/my-demos" element={<ProtectedRoute><MyDemosPage /></ProtectedRoute>} />
          <Route path="/demos/:demoId" element={<DemoDetailsPage />} />
          <Route path="/musicians" element={<MusicianSearchPage />} />
          <Route path="/musicians/:userId" element={<MusicianProfilePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/new" element={<ProtectedRoute><CreateProjectPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId" element={<ProjectDetailsPage />} />
          <Route path="/my-projects" element={<ProtectedRoute><ProjectsPage mine /></ProtectedRoute>} />
          <Route path="/invites" element={<ProtectedRoute><InvitesPage /></ProtectedRoute>} />
          <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
          <Route path="/upload" element={<ProtectedRoute><UploadDemoPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<PlaceholderPage />} />
      </Routes>
      {isAuthRoute && (
        <Routes location={location}>
          <Route path="/login" element={<LoginPage modal />} />
          <Route path="/register" element={<RegisterPage modal />} />
        </Routes>
      )}
      {isUploadModal && (
        <Routes location={location}>
          <Route path="/upload" element={<ProtectedRoute><UploadDemoPage modal /></ProtectedRoute>} />
        </Routes>
      )}
    </>
  );
}
