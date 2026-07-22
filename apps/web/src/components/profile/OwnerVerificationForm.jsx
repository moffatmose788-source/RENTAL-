import { useState } from "react";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../../lib/firebase";
import { api } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";

const DOC_FIELDS = [
  { key: "idDocUrl", label: "National ID (front & back)" },
  { key: "passportUrl", label: "Passport (if no national ID)" },
  { key: "businessCertUrl", label: "Business certificate (if listing as a company)" },
  { key: "ownershipDocUrl", label: "Proof of property ownership" },
  { key: "utilityBillUrl", label: "Recent utility bill" },
];

export function OwnerVerificationForm() {
  const { profile, refreshSession } = useAuth();
  const [files, setFiles] = useState({});
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (profile?.verificationStatus === "pending") {
    return <StatusNote text="Your documents are under review. This usually takes 1–2 business days." tone="amber" />;
  }
  if (profile?.verificationStatus === "verified") {
    return <StatusNote text="You're verified ✓ — listings you publish will show the verified badge." tone="teal" />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setUploading(true);
    try {
      const docs = {};
      for (const [key, file] of Object.entries(files)) {
        if (!file) continue;
        const path = `verification/${profile.uid}/${key}-${Date.now()}-${file.name}`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, file);
        docs[key] = await getDownloadURL(storageRef);
      }
      if (!docs.idDocUrl && !docs.passportUrl) {
        throw new Error("Upload at least a National ID or Passport.");
      }
      await api.post("/users/me/verification", { docs });
      await refreshSession();
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (submitted) {
    return <StatusNote text="Submitted! We'll email you once it's reviewed." tone="amber" />;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-5">
      <div>
        <h2 className="font-display text-xl text-navy-950" style={{ fontFamily: "Fraunces, serif" }}>
          Get verified
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Verified owners get a badge on every listing and rank higher in search — it's how tenants know you're real.
        </p>
      </div>

      {DOC_FIELDS.map(({ key, label }) => (
        <div key={key}>
          <label className="block text-sm font-medium text-navy-950 mb-1">{label}</label>
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={(e) => setFiles((f) => ({ ...f, [key]: e.target.files?.[0] }))}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>
      ))}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        disabled={uploading}
        className="text-white font-semibold rounded-lg px-6 py-2.5 text-sm disabled:opacity-60"
        style={{ background: "#0F8B8D" }}
      >
        {uploading ? "Uploading…" : "Submit for review"}
      </button>
    </form>
  );
}

function StatusNote({ text, tone }) {
  const bg = tone === "teal" ? "rgba(15,139,141,.08)" : "#FBF1DF";
  const color = tone === "teal" ? "#0F8B8D" : "#8A6116";
  return (
    <div className="max-w-lg rounded-lg p-4 text-sm" style={{ background: bg, color }}>
      {text}
    </div>
  );
}
