import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getUserProfile,
  updateUserProfile,
  submitVerification,
  reviewVerification,
  setSuspended,
  listPendingVerifications,
} from "../services/user.service.js";

export const getMe = asyncHandler(async (req, res) => {
  res.json(await getUserProfile(req.user.uid));
});

export const updateMe = asyncHandler(async (req, res) => {
  res.json(await updateUserProfile(req.user.uid, req.body));
});

/** POST /api/users/me/verification — owner/tenant submits ID + docs for review. */
export const submitMyVerification = asyncHandler(async (req, res) => {
  res.json(await submitVerification(req.user.uid, req.body.docs));
});

/** GET /api/users/verifications — admin queue of pending owner verifications. */
export const getPendingVerifications = asyncHandler(async (req, res) => {
  res.json(await listPendingVerifications());
});

/** POST /api/users/:uid/verification/review — admin approves/rejects. */
export const postReviewVerification = asyncHandler(async (req, res) => {
  const { approve, rejectionReason } = req.body;
  res.json(
    await reviewVerification(req.params.uid, {
      approve: !!approve,
      rejectionReason,
      adminId: req.user.uid,
    })
  );
});

/** POST /api/users/:uid/suspend — admin suspends/unsuspends an account. */
export const postSuspendUser = asyncHandler(async (req, res) => {
  const { suspended, reason } = req.body;
  await setSuspended(req.params.uid, !!suspended, { adminId: req.user.uid, reason });
  res.json({ message: suspended ? "User suspended" : "User unsuspended" });
});
