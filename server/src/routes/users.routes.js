import { Router } from "express";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { requireRole } from "../middleware/requireRole.js";
import {
  getMe,
  updateMe,
  submitMyVerification,
  getPendingVerifications,
  postReviewVerification,
  postSuspendUser,
} from "../controllers/user.controller.js";

const router = Router();

// Self-service — any authenticated user
router.get("/me", verifyFirebaseToken, getMe);
router.patch("/me", verifyFirebaseToken, updateMe);
router.post("/me/verification", verifyFirebaseToken, submitMyVerification);

// Admin-only moderation & verification queue
router.get(
  "/verifications",
  verifyFirebaseToken,
  requireRole(["super_admin"]),
  getPendingVerifications
);
router.post(
  "/:uid/verification/review",
  verifyFirebaseToken,
  requireRole(["super_admin"]),
  postReviewVerification
);
router.post(
  "/:uid/suspend",
  verifyFirebaseToken,
  requireRole(["super_admin"]),
  postSuspendUser
);

export default router;
