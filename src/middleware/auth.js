/**
 * Middleware: requires an authenticated session.
 */
export function isAuthenticated(req, res, next) {
  if (req.session.user) return next();
  res.redirect("/login");
}

/**
 * Middleware: requires admin role.
 */
export function isAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === "admin") return next();
  res.redirect("/");
}

/**
 * Middleware: requires seller role.
 */
export function isSeller(req, res, next) {
  if (req.session.user && req.session.user.role === "seller") return next();
  res.redirect("/");
}
