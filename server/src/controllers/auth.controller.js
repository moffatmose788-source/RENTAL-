import { auth } from "../firebase-admin.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/errorHandler.js";
import { createUserProfile, getUserProfile } from "../services/user.service.js";

/**
 * POST /api/auth/register
 * Called right after the client creates the Firebase Auth user
 * (createUserWithEmailAndPassword / phone sign-in) with the resulting idToken.
 * This is what actually creates the Firestore profile + assigns the role claim —
 * a Firebase Auth account alone has no role and can't do anything yet.
 */
export const register = asyncHandler(async (req, res) => {
  const { fullName, phone, role } = req.body;

  if (!fullName || !role) {
    throw new ApiError(400, "fullName and role are required");
  }

  const profile = await createUserProfile({
    uid: req.user.uid,
    email: req.user.email,
    phone,
    fullName,
    role,
  });

  res.status(201).json({
    user: profile,
    note: "Call getIdToken(true) on the client to refresh claims before making role-gated requests.",
  });
});

/** GET /api/auth/session — returns the caller's profile + effective claims, for app bootstrap. */
export const session = asyncHandler(async (req, res) => {
  const profile = await getUserProfile(req.user.uid);
  res.json({ ...req.user, profile });
});

/**
 * POST /api/auth/bootstrap-super-admin
 * One-time-only: grants super_admin to the exact email configured in
 * BOOTSTRAP_SUPER_ADMIN_EMAIL. Intended to be called once during setup, then
 * effectively dead (it will refuse to run again once that account is already an admin).
 */
export const bootstrapSuperAdmin = asyncHandler(async (req, res) => {
  const configuredEmail = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL;

  if (!configuredEmail || req.user.email !== configuredEmail) {
    throw new ApiError(403, "Not authorized to bootstrap an admin account");
  }
  if (req.user.role === "super_admin") {
    throw new ApiError(400, "This account is already a super admin");
  }

  await auth.setCustomUserClaims(req.user.uid, {
    role: "super_admin",
    verified: true,
    suspended: false,
  });

  res.json({ message: "Super admin granted. Refresh the ID token to pick up the new role." });
});
