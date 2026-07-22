import { auth, db } from "../firebase-admin.js";
import { ApiError } from "../middleware/errorHandler.js";

const ALLOWED_SIGNUP_ROLES = ["tenant", "property_owner"]; // never let signup grant admin/manager

export async function createUserProfile({ uid, email, phone, fullName, role }) {
  if (!ALLOWED_SIGNUP_ROLES.includes(role)) {
    throw new ApiError(400, "Invalid role for self-signup");
  }

  const userDoc = {
    uid,
    role,
    fullName,
    email: email || null,
    phone: phone || null,
    photoURL: null,
    verified: false,
    verificationStatus: "unverified",
    verificationDocs: {},
    suspended: false,
    notificationPrefs: { email: true, sms: true, whatsapp: false, push: true },
    fcmTokens: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await db.collection("users").doc(uid).set(userDoc);

  // Custom claims are what the API and Firestore rules actually trust.
  await auth.setCustomUserClaims(uid, { role, verified: false, suspended: false });

  return userDoc;
}

export async function getUserProfile(uid) {
  const snap = await db.collection("users").doc(uid).get();
  if (!snap.exists) throw new ApiError(404, "User profile not found");
  return snap.data();
}

export async function updateUserProfile(uid, updates) {
  // Whitelist: profile fields a user may self-edit. role/verified/suspended are excluded —
  // those only ever change through submitVerification / admin review / moderation actions.
  const allowed = ["fullName", "photoURL", "notificationPrefs"];
  const safeUpdates = Object.fromEntries(
    Object.entries(updates).filter(([key]) => allowed.includes(key))
  );
  safeUpdates.updatedAt = new Date().toISOString();

  await db.collection("users").doc(uid).update(safeUpdates);
  return getUserProfile(uid);
}

export async function submitVerification(uid, docs) {
  // docs = { idDocUrl?, passportUrl?, businessCertUrl?, ownershipDocUrl?, utilityBillUrl? }
  await db.collection("users").doc(uid).update({
    verificationDocs: docs,
    verificationStatus: "pending",
    updatedAt: new Date().toISOString(),
  });
  return getUserProfile(uid);
}

export async function reviewVerification(uid, { approve, rejectionReason, adminId }) {
  const status = approve ? "verified" : "rejected";

  await db.collection("users").doc(uid).update({
    verificationStatus: status,
    verified: approve,
    verifiedAt: approve ? new Date().toISOString() : null,
    rejectionReason: approve ? null : rejectionReason || "Documents did not meet requirements",
    updatedAt: new Date().toISOString(),
  });

  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, {
    ...user.customClaims,
    verified: approve,
  });

  await db.collection("auditLogs").add({
    adminId,
    action: approve ? "verify_user" : "reject_user",
    targetType: "user",
    targetId: uid,
    createdAt: new Date().toISOString(),
  });

  return getUserProfile(uid);
}

export async function setSuspended(uid, suspended, { adminId, reason }) {
  await db.collection("users").doc(uid).update({
    suspended,
    suspendedReason: suspended ? reason : null,
    updatedAt: new Date().toISOString(),
  });

  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...user.customClaims, suspended });
  // Revoke existing sessions so the suspension takes effect immediately.
  await auth.revokeRefreshTokens(uid);

  await db.collection("auditLogs").add({
    adminId,
    action: suspended ? "suspend_user" : "unsuspend_user",
    targetType: "user",
    targetId: uid,
    metadata: { reason },
    createdAt: new Date().toISOString(),
  });
}

export async function listPendingVerifications() {
  const snap = await db
    .collection("users")
    .where("verificationStatus", "==", "pending")
    .orderBy("updatedAt", "asc")
    .get();
  return snap.docs.map((d) => d.data());
}
