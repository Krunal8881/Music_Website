import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User, { USER_ROLES } from "../models/User.js";
import toPublicUser from "../utils/publicUser.js";

const COOKIE_NAME = "soundstage_token";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_MAX_PASSWORD_BYTES = 72;

function getCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}

function setSessionCookie(response, userId) {
  const token = jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
  response.cookie(COOKIE_NAME, token, getCookieOptions());
}

function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export async function register(request, response, next) {
  try {
    const { name, email, password, role = "other" } = request.body || {};
    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      throw invalidInput("Name must be between 2 and 80 characters.");
    }
    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      throw invalidInput("Enter a valid email address.");
    }
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES
    ) {
      throw invalidInput("Password must be at least 8 characters and no more than 72 bytes.");
    }
    if (typeof role !== "string" || !USER_ROLES.includes(role)) {
      throw invalidInput("Select a valid musician role.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      password: passwordHash,
      role,
    });

    setSessionCookie(response, user._id);
    return response.status(201).json({ user: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export async function login(request, response, next) {
  try {
    const { email, password } = request.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (
      !EMAIL_PATTERN.test(normalizedEmail) ||
      typeof password !== "string" ||
      Buffer.byteLength(password, "utf8") > BCRYPT_MAX_PASSWORD_BYTES
    ) {
      throw invalidInput("Enter a valid email address and password.");
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    const passwordMatches =
      user && (await bcrypt.compare(password, user.password));

    if (!passwordMatches) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    if (user.isActive === false) {
      return response.status(403).json({ message: "This account has been suspended." });
    }

    setSessionCookie(response, user._id);
    return response.json({ user: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
}

export function getCurrentUser(request, response) {
  return response.json({ user: toPublicUser(request.user) });
}

export function logout(request, response) {
  const io = request.app.get("io");
  io?.in(`user:${request.user._id.toString()}`).disconnectSockets(true);
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  response.clearCookie(COOKIE_NAME, clearOptions);
  return response.status(204).end();
}
