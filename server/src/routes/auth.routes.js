import { Router } from "express";
import { verifyFirebaseToken } from "../middleware/verifyFirebaseToken.js";
import { register, session, bootstrapSuperAdmin } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", verifyFirebaseToken, register);
router.get("/session", verifyFirebaseToken, session);
router.post("/bootstrap-super-admin", verifyFirebaseToken, bootstrapSuperAdmin);

export default router;
