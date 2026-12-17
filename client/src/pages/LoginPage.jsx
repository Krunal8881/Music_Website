import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthFormShell, AuthLink, FormError, FormField } from "../components/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage({ modal = false }) {
  const { login } = useAuth();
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
      const user = await login({
        email: formData.get("email"),
        password: formData.get("password"),
      });
      navigate(
        user.isAdmin ? "/admin" : location.state?.from?.pathname || "/profile",
        { replace: true },
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to log in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthFormShell modal={modal} title="Welcome back." subtitle="Pick up where the music left off.">
      <form className="auth-form-stack mt-8 space-y-5" onSubmit={handleSubmit}>
        <FormField label="Email" name="email" type="email" autoComplete="email" />
        <FormField label="Password" name="password" type="password" autoComplete="current-password" />
        {error && <FormError>{error}</FormError>}
        <button className="auth-submit w-full rounded-xl bg-lime px-5 py-3.5 text-sm font-bold text-ink transition hover:bg-[#e5ff9a] disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-white/50">
        New to Sound Stage? <AuthLink className="font-semibold text-lime hover:underline" to="/register">Create an account</AuthLink>
      </p>
    </AuthFormShell>
  );
}
