/**
 * requireRole(["super_admin"]) or requireRole(["property_owner", "super_admin"])
 * Must run AFTER verifyFirebaseToken.
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "You don't have permission to do that" });
    }
    next();
  };
}

/** Shortcut: route requires the caller's verified flag to be true (e.g. publishing a listing). */
export function requireVerified(req, res, next) {
  if (!req.user?.verified) {
    return res.status(403).json({ error: "Your account must be verified first" });
  }
  next();
}
