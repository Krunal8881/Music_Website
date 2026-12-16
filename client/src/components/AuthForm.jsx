import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";

export function AuthLink({ to, state, ...props }) {
  const location = useLocation();
  const isAuthRoute = location.pathname === "/login" || location.pathname === "/register";
  const defaultBackground = isAuthRoute
    ? { ...location, pathname: "/", search: "", hash: "", state: null }
    : location;
  const backgroundLocation = location.state?.backgroundLocation || defaultBackground;
  const inheritedState = location.state?.from
    ? { from: location.state.from }
    : {};

  return (
    <Link
      {...props}
      to={to}
      state={{ ...inheritedState, ...state, backgroundLocation }}
    />
  );
}

function AuthArtPanel() {
  return (
    <section className="auth-art-panel relative hidden overflow-hidden lg:block">
      <Link className="auth-brand" to="/" aria-label="Sound Stage home"><BrandLogo /></Link>
      <div className="auth-art-content">
        <p className="auth-art-eyebrow">A home for independent music</p>
        <h2>Make something<br />that moves people.</h2>
        <p className="auth-art-copy">Find your collaborators, share your sound, and build the next great track together.</p>
        <div className="auth-art-card" aria-hidden="true">
          <div className="auth-art-card-top">
            <span className="auth-art-live-dot" />
            <span>IN THE STUDIO</span>
          </div>
          <div className="auth-waveform">
            {[32, 58, 82, 48, 112, 72, 126, 88, 54, 96].map((height, index) => (
              <span key={index} style={{ height, "--bar-delay": `${index * -55}ms` }} />
            ))}
          </div>
          <div className="auth-art-card-bottom">
            <span>Sound Stage</span>
            <span>01 — 10</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function AuthFormPanel({ title, subtitle, children, modal }) {
  return (
    <section className="auth-form-panel flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
      <div className="auth-form-content w-full max-w-md">
        <Link className="auth-mobile-brand mb-10 inline-block lg:hidden" to="/" aria-label="Sound Stage home"><BrandLogo /></Link>
        <p className="auth-form-eyebrow">Sound Stage</p>
        <h1 className="auth-form-title" id={modal ? "auth-modal-title" : undefined}>{title}</h1>
        <p className="auth-form-subtitle">{subtitle}</p>
        {children}
      </div>
    </section>
  );
}

export function AuthFormShell({ title, subtitle, children, variant = "default", modal = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dialogRef = useRef(null);

  function closeModal() {
    const background = location.state?.backgroundLocation;
    navigate(
      background
        ? {
            pathname: background.pathname,
            search: background.search,
            hash: background.hash,
            state: background.state,
          }
        : "/",
      { replace: true },
    );
  }

  useEffect(() => {
    if (!modal) return undefined;

    const dialog = dialogRef.current;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (dialog?.querySelector("input:not([disabled]), select:not([disabled])") || dialog)?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
      )];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [modal, location, navigate]);

  if (modal) {
    return (
      <div
        className="auth-modal-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        <section
          ref={dialogRef}
          className={`auth-modal-card auth-page auth-page-${variant}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          tabIndex={-1}
        >
          <button className="auth-modal-close" type="button" onClick={closeModal} aria-label="Close dialog">
            <X size={19} />
          </button>
          <AuthArtPanel />
          <AuthFormPanel title={title} subtitle={subtitle} modal>{children}</AuthFormPanel>
        </section>
      </div>
    );
  }

  return (
    <main className={`auth-page auth-page-${variant} grid min-h-screen lg:grid-cols-[0.8fr_1.2fr] bg-[#080d2a] text-white`}>
      <AuthArtPanel />
      <AuthFormPanel title={title} subtitle={subtitle}>{children}</AuthFormPanel>
    </main>
  );
}

export function FormField({ label, name, type = "text", autoComplete, ...props }) {
  return (
    <label className="auth-form-field block space-y-2 text-sm font-medium text-white/75">
      {label}
      <input
        className="auth-field-input w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none transition placeholder:text-white/25 focus:border-lime/60"
        name={name}
        type={type}
        autoComplete={autoComplete}
        required
        {...props}
      />
    </label>
  );
}

export function FormError({ children }) {
  return (
    <p className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">
      {children}
    </p>
  );
}
