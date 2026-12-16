import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { USER_ROLES } from "../utils/roles.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AuthFormShell, AuthLink, FormError, FormField } from "../components/AuthForm.jsx";

export default function RegisterPage({ modal = false }) {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      await register({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password"),
        role: formData.get("role"),
      });
      navigate(location.state?.from?.pathname || "/profile", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to create your account. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormShell modal={modal} variant="register" title="Make room for good music." subtitle="Create your account and meet your next collaborator.">
      <form className="auth-form-stack mt-8 space-y-5" onSubmit={handleSubmit}>
        <FormField label="Name" name="name" autoComplete="name" minLength={2} maxLength={80} />
        <FormField label="Email" name="email" type="email" autoComplete="email" />
        <FormField label="Password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        <label className="auth-form-field">
          Your role
          <select className="auth-field-input w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="role" defaultValue="other">
            {USER_ROLES.map((role) => (
              <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>
            ))}
          </select>
        </label>
        {error && <FormError>{error}</FormError>}
        <button className="auth-submit w-full rounded-xl bg-lime px-5 py-3.5 text-sm font-bold text-ink transition hover:bg-[#e5ff9a] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-white/50">
        Already have an account? <AuthLink className="font-semibold text-lime hover:underline" to="/login">Log in</AuthLink>
      </p>
    </AuthFormShell>
  );
}
