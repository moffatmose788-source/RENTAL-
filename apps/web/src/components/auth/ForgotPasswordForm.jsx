import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function ForgotPasswordForm() {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await forgotPassword(email);
      // Always show success, even if the email isn't registered — don't reveal account existence.
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="max-w-md w-full mx-auto text-center space-y-3">
        <h1 className="font-display text-2xl text-navy-950" style={{ fontFamily: "Fraunces, serif" }}>
          Check your inbox
        </h1>
        <p className="text-sm text-gray-500">
          If an account exists for <strong>{email}</strong>, we've sent a link to reset your password.
        </p>
        <Link to="/login" className="text-teal-600 font-semibold text-sm">Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md w-full mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl text-navy-950" style={{ fontFamily: "Fraunces, serif" }}>
          Reset your password
        </h1>
        <p className="text-sm text-gray-500 mt-1">We'll email you a reset link.</p>
      </div>
      <input
        required
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="w-full text-white font-semibold rounded-lg py-3 text-sm disabled:opacity-60"
        style={{ background: "#0C2340" }}
      >
        {submitting ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
