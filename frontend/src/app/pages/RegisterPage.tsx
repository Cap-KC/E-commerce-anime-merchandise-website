// ============================================================================
// src/app/pages/RegisterPage.tsx
//
// NOTE ON VALIDATION: We check the form with the SAME regex rules as the
// backend (see src/lib/validation.ts) so the user gets instant feedback
// without waiting on a network request. The backend re-checks everything
// again anyway - client-side validation is just for a nicer experience,
// never something the server should trust blindly.
// ============================================================================

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { useAuth, ApiError } from "../../context/AuthContext";
import { validateRegisterForm } from "../../lib/validation";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    // Run the same regex checks the backend runs, so obvious mistakes are
    // caught instantly instead of round-tripping to the server first.
    const errors = validateRegisterForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await register(form);
      toast.success("Account created! Welcome to True Warrior Merch.");
      navigate("/");
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setFieldErrors(err.details);
      }
      setErrorMessage(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-[#0B0C10] min-h-[80vh] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md bg-[#1F2833] border border-white/10 rounded-2xl p-8">
        <h1 className="text-3xl font-bold text-white mb-2">Create Your Account</h1>
        <p className="text-[#C5C6C7] mb-8">Join the community and start collecting.</p>

        {errorMessage && (
          <div className="mb-6 bg-red-500/10 border border-red-500/40 text-red-400 rounded-lg px-4 py-3 text-sm">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="First Name"
              value={form.firstName}
              error={fieldErrors.firstName}
              onChange={(v) => updateField("firstName", v)}
            />
            <FormField
              label="Last Name"
              value={form.lastName}
              error={fieldErrors.lastName}
              onChange={(v) => updateField("lastName", v)}
            />
          </div>

          <FormField
            label="Email"
            type="email"
            value={form.email}
            error={fieldErrors.email}
            onChange={(v) => updateField("email", v)}
          />

          <FormField
            label="Phone (optional)"
            type="tel"
            value={form.phone}
            error={fieldErrors.phone}
            onChange={(v) => updateField("phone", v)}
          />

          <FormField
            label="Password"
            type="password"
            value={form.password}
            error={fieldErrors.password}
            hint="8+ characters with uppercase, lowercase, a number, and a symbol."
            onChange={(v) => updateField("password", v)}
          />

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#FF6B35] hover:bg-[#FF8555] disabled:opacity-50 text-white py-3 rounded-lg font-bold transition-all shadow-[0_0_20px_rgba(255,107,53,0.3)]"
          >
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-[#C5C6C7] mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-[#FF6B35] hover:text-[#FF8555] font-bold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

/** A small reusable labeled input with an inline validation error message. */
function FormField({
  label,
  value,
  onChange,
  error,
  hint,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-white mb-2 text-sm">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-[#0B0C10] border rounded-lg py-3 px-4 text-white placeholder:text-[#C5C6C7] focus:outline-none focus:ring-2 focus:ring-[#FF6B35] focus:border-transparent transition-all ${
          error ? "border-red-500" : "border-white/10"
        }`}
      />
      {error ? (
        <p className="text-red-400 text-xs mt-1">{error}</p>
      ) : hint ? (
        <p className="text-[#C5C6C7] text-xs mt-1">{hint}</p>
      ) : null}
    </div>
  );
}
