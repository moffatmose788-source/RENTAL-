import { useEffect, useRef, useState } from "react";
import { RecaptchaVerifier, linkWithPhoneNumber } from "firebase/auth";
import { firebaseAuth } from "../../lib/firebase";
import { api } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";

/**
 * Links (not just signs in with) a phone number to the ALREADY signed-in user,
 * since accounts here start as email/password. Firebase confirms the OTP; once
 * confirmed we PATCH the verified number into the Firestore profile.
 */
export function PhoneVerification({ onVerified }) {
  const { refreshSession } = useAuth();
  const recaptchaRef = useRef(null);
  const [phone, setPhone] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!recaptchaRef.current) {
      recaptchaRef.current = new RecaptchaVerifier(firebaseAuth, "recaptcha-container", {
        size: "invisible",
      });
    }
  }, []);

  const sendCode = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await linkWithPhoneNumber(
        firebaseAuth.currentUser,
        phone,
        recaptchaRef.current
      );
      setConfirmation(result);
    } catch (err) {
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setBusy(false);
    }
  };

  const confirmCode = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await confirmation.confirm(code);
      await api.patch("/users/me", { phone }); // sync verified number into Firestore profile
      await refreshSession();
      onVerified?.();
    } catch {
      setError("That code didn't match. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm space-y-4">
      <div id="recaptcha-container" />
      {!confirmation ? (
        <form onSubmit={sendCode} className="space-y-3">
          <label className="block text-sm font-semibold text-navy-950">Phone number</label>
          <input
            required
            type="tel"
            placeholder="+2547XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={busy}
            className="w-full text-white font-semibold rounded-lg py-2.5 text-sm disabled:opacity-60"
            style={{ background: "#0F8B8D" }}
          >
            {busy ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <form onSubmit={confirmCode} className="space-y-3">
          <label className="block text-sm font-semibold text-navy-950">Enter the 6-digit code</label>
          <input
            required
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm tracking-widest text-center"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={busy}
            className="w-full text-white font-semibold rounded-lg py-2.5 text-sm disabled:opacity-60"
            style={{ background: "#0F8B8D" }}
          >
            {busy ? "Verifying…" : "Verify"}
          </button>
        </form>
      )}
    </div>
  );
}
