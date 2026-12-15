import jwt from "jsonwebtoken";
import User from "../models/User.js";

const COOKIE_NAME = "soundstage_token";

export default async function requireAuth(request, response, next) {
  const authorization = request.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  const token = request.cookies?.[COOKIE_NAME] || bearerToken;

  if (!token) {
    return response.status(401).json({ message: "Authentication required." });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return response.status(401).json({ message: "Invalid or expired session." });
  }

  if (typeof payload !== "object" || typeof payload.sub !== "string") {
    return response.status(401).json({ message: "Invalid session." });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return response.status(401).json({ message: "Account no longer exists." });
    }
    if (user.isActive === false) {
      return response.status(403).json({ message: "This account has been suspended." });
    }

    request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
