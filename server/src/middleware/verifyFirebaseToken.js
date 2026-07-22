import { auth } from "../firebase-admin.js";

/**
 * Verifies the Firebase ID token sent as `Authorization: Bearer <idToken>`.
 * On success, attaches req.user = { uid, role, verified, suspended, email, ...decodedClaims }
 * Role/verified/suspended come from CUSTOM CLAIMS set server-side only (see auth.controller.js) —
 * never trust anything the client claims about its own role.
 */
export async function verifyFirebaseToken(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  try {
    const decoded = await auth.verifyIdToken(token, /* checkRevoked */ true);

    if (decoded.suspended) {
      return res.status(403).json({ error: "Account suspended" });
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
      role: decoded.role || "tenant",
      verified: decoded.verified || false,
      suspended: decoded.suspended || false,
    };
    next();
  } catch (err) {
    if (err.code === "auth/id-token-revoked") {
      return res.status(401).json({ error: "Session revoked, please sign in again" });
    }
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/** Optional auth: attaches req.user if a valid token is present, but never rejects. Used on
 * routes tenants can browse without logging in (e.g. public property listing reads). */
export async function optionalFirebaseToken(req, _res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return next();

  try {
    const decoded = await auth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role || "tenant",
      verified: decoded.verified || false,
    };
  } catch {
    // ignore — treat as anonymous
  }
  next();
}
