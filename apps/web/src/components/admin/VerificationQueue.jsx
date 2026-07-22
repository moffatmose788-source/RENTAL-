import { useEffect, useState } from "react";
import { api } from "../../lib/apiClient";

export function VerificationQueue() {
  const [users, setUsers] = useState(null);
  const [busyUid, setBusyUid] = useState(null);

  const load = () => api.get("/users/verifications").then(setUsers);

  useEffect(() => {
    load();
  }, []);

  const review = async (uid, approve) => {
    setBusyUid(uid);
    const rejectionReason = approve
      ? undefined
      : window.prompt("Reason for rejection (shown to the owner):") || "Documents unclear";
    try {
      await api.post(`/users/${uid}/verification/review`, { approve, rejectionReason });
      await load();
    } finally {
      setBusyUid(null);
    }
  };

  if (!users) return <p className="text-sm text-gray-400 p-6">Loading queue…</p>;
  if (users.length === 0) return <p className="text-sm text-gray-400 p-6">No pending verifications 🎉</p>;

  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="font-display text-xl text-navy-950" style={{ fontFamily: "Fraunces, serif" }}>
        Pending verifications ({users.length})
      </h2>
      {users.map((u) => (
        <div key={u.uid} className="border border-gray-200 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-semibold text-navy-950">{u.fullName}</p>
              <p className="text-sm text-gray-500">{u.email} · {u.phone}</p>
              <p className="text-xs text-gray-400 mt-1 uppercase tracking-wide">{u.role}</p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={busyUid === u.uid}
                onClick={() => review(u.uid, true)}
                className="text-white text-xs font-semibold px-3 py-1.5 rounded-lg disabled:opacity-50"
                style={{ background: "#0F8B8D" }}
              >
                Approve
              </button>
              <button
                disabled={busyUid === u.uid}
                onClick={() => review(u.uid, false)}
                className="text-navy-950 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-300 disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {Object.entries(u.verificationDocs || {}).map(([key, url]) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-xs px-2 py-1 rounded-md"
                style={{ background: "rgba(15,139,141,.08)", color: "#0F8B8D" }}
              >
                {key.replace("Url", "")}
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
