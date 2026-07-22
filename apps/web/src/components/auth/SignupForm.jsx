import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ROLES = [
  { value: "tenant", label: "I'm looking for a place", hint: "Browse & contact owners" },
  { value: "property_owner", label: "I own property to list", hint: "Post listings directly" },
];

export function SignupForm() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role: "tenant",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signup(form);
      navigate("/verify-email");
    } catch (err) {
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md w-full mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl text-navy-950" style={{ fontFamily: "Fraunces, serif" }}>
          Create your account
        </h1>
        <p className="text-sm text-gray-500 mt-1">No agents, no commissions — just you and the owner.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {ROLES.map((r) => (
          <button
            type="button"
            key={r.value}
            onClick={() => setForm((f) => ({ ...f, role: r.value }))}
            className={`text-left p-3 rounded-xl border-2 transition ${
              form.role === r.value
                ? "border-teal-500 bg-teal-50"
                : "border-gray-200 hover:border-gray-300"
            }`}
            style={form.role === r.value ? { borderColor: "#0F8B8D", background: "rgba(15,139,141,.08)" } : {}}
          >
            <p className="text-sm font-semibold text-navy-950">{r.label}</p>
            <p className="text-xs text-gray-500 mt-0.5">{r.hint}</p>
          </button>
        ))}
      </div>

      <input
        required
        placeholder="Full name"
        value={form.fullName}
        onChange={update("fullName")}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      <input
        required
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={update("email")}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      <input
        required
        type="tel"
        placeholder="Phone (+2547...)"
        value={form.phone}
        onChange={update("phone")}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />
      <input
        required
        type="password"
        minLength={8}
        placeholder="Password (min 8 characters)"
        value={form.password}
        onChange={update("password")}
        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
      />

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-navy-900 text-white font-semibold rounded-lg py-3 text-sm disabled:opacity-60"
        style={{ background: "#0C2340" }}
      >
        {submitting ? "Creating account…" : "Create account"}
      </button>

      <p className="text-sm text-center text-gray-500">
        Already have an account? <Link to="/login" className="text-teal-600 font-semibold">Sign in</Link>
      </p>
    </form>
  );
}
