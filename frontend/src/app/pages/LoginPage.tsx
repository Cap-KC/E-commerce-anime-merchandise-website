// ============================================================================
// src/app/pages/LoginPage.tsx
// ============================================================================

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuth, ApiError } from "../../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/"); // send them home after logging in
    } catch (err) {
      // ApiError carries the friendly message our backend sent
      setErrorMessage(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-[#0B0C10] min-h-[80vh] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md bg-[#1F2833] border border-white/10 rounded-2xl p-8">
        <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
        <p className="text-[#C5C6C7] mb-8">Log in to track orders and check out faster.</p>

        {errorMessage && (
          <div className="mb-6 bg-red-500/10 border border-red-500/40 text-red-400 rounded-lg px-4 py-3 text-sm">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-white mb-2 text-sm">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-[#0B0C10] border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-white mb-2 text-sm">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#0B0C10] border border-white/10 rounded-lg py-3 px-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-3 rounded-lg font-bold transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)]"
          >
            {isSubmitting ? "Logging in..." : "Log In"}
          </button>
        </form>

        <p className="text-center text-[#C5C6C7] mt-6">
          Don't have an account?{" "}
          <Link to="/register" className="text-[#FF6B35] hover:text-[#FF8555] font-bold">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
