import { useState } from "react";
import { api } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";

export function ProfileEditForm() {
  const { profile, refreshSession } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [prefs, setPrefs] = useState(
    profile?.notificationPrefs || { email: true, sms: true, whatsapp: false, push: true }
  );
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const togglePref = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    await api.patch("/users/me", { fullName, notificationPrefs: prefs });
    await refreshSession();
    setSaving(false);
    setSaved(true);
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-5">
      <div>
        <label className="block text-sm font-semibold text-navy-950 mb-1">Full name</label>
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm"
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-navy-950 mb-2">Notify me by</p>
        <div className="space-y-2">
          {Object.entries({ email: "Email", sms: "SMS", whatsapp: "WhatsApp", push: "Push" }).map(
            ([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={!!prefs[key]} onChange={() => togglePref(key)} />
                {label}
              </label>
            )
          )}
        </div>
      </div>

      <button
        disabled={saving}
        className="text-white font-semibold rounded-lg px-6 py-2.5 text-sm disabled:opacity-60"
        style={{ background: "#0C2340" }}
      >
        {saving ? "Saving…" : "Save changes"}
      </button>
      {saved && <span className="ml-3 text-sm text-teal-600">Saved ✓</span>}
    </form>
  );
}
