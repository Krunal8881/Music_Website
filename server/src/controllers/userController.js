import mongoose from "mongoose";
import {
  deleteStoredProfilePhoto,
  storeProfilePhoto,
} from "../config/localProfilePhotoStorage.js";
import Demo from "../models/Demo.js";
import User, { USER_ROLES } from "../models/User.js";
import toPublicUser from "../utils/publicUser.js";

const PROFILE_FIELDS = "name photoUrl bio role skills genres location createdAt";

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseList(value, field, maxItems, maxLength, lowercase = false) {
  if (typeof value !== "string" && !Array.isArray(value)) {
    throw httpError(`${field} must be a list of text values.`, 400);
  }

  const items = (Array.isArray(value) ? value : value.split(","))
    .map((item) => {
      if (typeof item !== "string") {
        throw httpError(`${field} must contain only text values.`, 400);
      }
      const trimmed = item.trim();
      return lowercase ? trimmed.toLowerCase() : trimmed;
    })
    .filter(Boolean);

  if (items.length > maxItems || items.some((item) => item.length > maxLength)) {
    throw httpError(`${field} has too many or too-long values.`, 400);
  }

  return [...new Set(items)];
}

function parsePhotoUrl(value) {
  if (typeof value !== "string") {
    throw httpError("Photo URL must be text.", 400);
  }
  const url = value.trim();
  if (!url) return "";
  if (url.length > 2048) {
    throw httpError("Photo URL must be 2048 characters or fewer.", 400);
  }

  try {
    const parsedUrl = new URL(url);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("Unsupported protocol");
    }
  } catch {
    throw httpError("Enter a valid HTTP or HTTPS photo URL.", 400);
  }

  return url;
}

export async function searchUsers(request, response, next) {
  try {
    const page = Number(request.query.page || 1);
    const limit = Number(request.query.limit || 12);
    const q = request.query.q ?? "";
    const role = request.query.role ?? "";
    const genre = request.query.genre ?? "";
    const location = request.query.location ?? "";

    if (![q, role, genre, location].every((value) => typeof value === "string")) {
      throw httpError("Search filters must be single text values.", 400);
    }
    if (!Number.isInteger(page) || page < 1) {
      throw httpError("Page must be a positive integer.", 400);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
      throw httpError("Limit must be between 1 and 30.", 400);
    }
    if (q.length > 80 || genre.length > 32 || location.length > 120) {
      throw httpError("One or more search filters are too long.", 400);
    }
    if (role && !USER_ROLES.includes(role)) {
      throw httpError("Select a valid musician role.", 400);
    }

    const filter = { isActive: { $ne: false } };
    if (q.trim()) filter.name = { $regex: escapeRegex(q.trim()), $options: "i" };
    if (role) filter.role = role;
    if (genre.trim()) filter.genres = genre.trim().toLowerCase();
    if (location.trim()) {
      filter.location = {
        $regex: escapeRegex(location.trim()),
        $options: "i",
      };
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select(PROFILE_FIELDS)
        .sort({ name: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    return response.json({
      items: items
        .map(toPublicUser)
        .map(({ email: _email, isAdmin: _isAdmin, ...profile }) => profile),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicProfile(request, response, next) {
  try {
    if (!mongoose.isValidObjectId(request.params.userId)) {
      throw httpError("Musician not found.", 404);
    }

    const user = await User.findOne({
      _id: request.params.userId,
      isActive: { $ne: false },
    }).select(PROFILE_FIELDS);
    if (!user) throw httpError("Musician not found.", 404);

    const demos = await Demo.find({ owner: user._id })
      .sort({ createdAt: -1 })
      .limit(12)
      .select("title description audioUrl audioFormat genres createdAt");

    const { email: _email, isAdmin: _isAdmin, ...profile } = toPublicUser(user);
    return response.json({ profile, demos });
  } catch (error) {
    return next(error);
  }
}

export async function getOwnProfile(request, response) {
  return response.json({ user: toPublicUser(request.user) });
}

export async function uploadOwnProfilePhoto(request, response, next) {
  try {
    if (!request.file) throw httpError("Choose a profile photo.", 400);

    const previousPhotoUrl = request.user.photoUrl;
    const { photoUrl } = await storeProfilePhoto(request.file, request.user._id);
    request.user.photoUrl = photoUrl;
    await request.user.save();

    if (previousPhotoUrl && previousPhotoUrl !== photoUrl) {
      try {
        await deleteStoredProfilePhoto(previousPhotoUrl, request.user._id);
      } catch {
        console.error("Updated profile photo, but the previous photo could not be removed.");
      }
    }

    return response.json({ user: toPublicUser(request.user) });
  } catch (error) {
    return next(error);
  }
}

export async function updateOwnProfile(request, response, next) {
  try {
    const body = request.body || {};
    const updates = {};

    if (Object.hasOwn(body, "name")) {
      if (typeof body.name !== "string") throw httpError("Name must be text.", 400);
      updates.name = body.name.trim();
      if (updates.name.length < 2 || updates.name.length > 80) {
        throw httpError("Name must be between 2 and 80 characters.", 400);
      }
    }
    if (Object.hasOwn(body, "photoUrl")) {
      updates.photoUrl = parsePhotoUrl(body.photoUrl);
    }
    if (Object.hasOwn(body, "bio")) {
      if (typeof body.bio !== "string" || body.bio.length > 1000) {
        throw httpError("Bio must be text and no more than 1000 characters.", 400);
      }
      updates.bio = body.bio.trim();
    }
    if (Object.hasOwn(body, "role")) {
      if (typeof body.role !== "string" || !USER_ROLES.includes(body.role)) {
        throw httpError("Select a valid musician role.", 400);
      }
      updates.role = body.role;
    }
    if (Object.hasOwn(body, "skills")) {
      updates.skills = parseList(body.skills, "Skills", 20, 40);
    }
    if (Object.hasOwn(body, "genres")) {
      updates.genres = parseList(body.genres, "Genres", 20, 32, true);
    }
    if (Object.hasOwn(body, "location")) {
      if (typeof body.location !== "string" || body.location.length > 120) {
        throw httpError("Location must be text and no more than 120 characters.", 400);
      }
      updates.location = body.location.trim();
    }

    request.user.set(updates);
    await request.user.save();
    return response.json({ user: toPublicUser(request.user) });
  } catch (error) {
    return next(error);
  }
}
