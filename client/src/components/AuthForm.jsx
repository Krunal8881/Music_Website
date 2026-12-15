import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";

export function AuthFormShell({ title, subtitle, children, variant = "default" }) {
  return (
    <main className={`auth-page auth-page-${variant} grid min-h-screen lg:grid-cols-[0.8fr_1.2fr] bg-[#080d2a] text-white`}>
      <section className="auth-art-panel relative hidden overflow-hidden lg:block">
        <Link className="auth-brand" to="/" aria-label="La Vida Music home"><BrandLogo /></Link>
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
                <span key={index} style={{ height }} />
          ))}
            </div>
            <div className="auth-art-card-bottom">
              <span>La Vida Music</span>
              <span>01 — 10</span>
            </div>
          </div>
        </div>
      </section>
      <section className="auth-form-panel flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="auth-form-content w-full max-w-md">
          <Link className="auth-mobile-brand mb-10 inline-block lg:hidden" to="/" aria-label="La Vida Music home"><BrandLogo /></Link>
          <p className="auth-form-eyebrow">La Vida Music</p>
          <h1 className="auth-form-title">{title}</h1>
          <p className="auth-form-subtitle">{subtitle}</p>
          {children}
        </div>
      </section>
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
