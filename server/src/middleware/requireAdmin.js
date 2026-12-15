export default function requireAdmin(request, response, next) {
  if (!request.user?.isAdmin) {
    return response.status(403).json({ message: "Administrator access required." });
  }

  return next();
}
