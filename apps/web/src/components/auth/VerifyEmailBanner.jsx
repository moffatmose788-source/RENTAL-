import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

export function VerifyEmailBanner() {
  const { firebaseUser, resendVerificationEmail } = useAuth();
  const [sent, setSent] = useState(false);

  if (!firebaseUser || firebaseUser.emailVerified) return null;

  return (
    <div className="bg-amber-50 border-b" style={{ background: "#FBF1DF", borderColor: "#F0A93A" }}>
      <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-between text-sm">
        <span className="text-navy-900">
          Verify your email to unlock messaging and bookings — check <strong>{firebaseUser.email}</strong>.
        </span>
        <button
          onClick={() => {
            resendVerificationEmail();
            setSent(true);
          }}
          disabled={sent}
          className="font-semibold text-teal-700 disabled:opacity-50"
        >
          {sent ? "Sent ✓" : "Resend email"}
        </button>
      </div>
    </div>
  );
}
