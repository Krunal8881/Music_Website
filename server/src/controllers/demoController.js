import mongoose from "mongoose";
import Demo from "../models/Demo.js";
import User from "../models/User.js";
import {
  deleteDemoAudio,
  deleteStoredAudio,
  storeAudio,
} from "../config/localAudioStorage.js";

const MAX_GENRES = 10;

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseGenres(value) {
  if (value === undefined || value === null || value === "") return [];

  const values = Array.isArray(value) ? value : [value];
  if (values.some((item) => typeof item !== "string")) {
    throw httpError("Genres must be text values.", 400);
  }

  const genres = values
    .flatMap((item) => item.split(","))
    .map((genre) => genre.trim().toLowerCase())
    .filter(Boolean);

  if (genres.some((genre) => genre.length > 32)) {
    throw httpError("Each genre tag must be 32 characters or fewer.", 400);
  }

  const uniqueGenres = [...new Set(genres)];
  if (uniqueGenres.length > MAX_GENRES) {
    throw httpError(`You can add up to ${MAX_GENRES} genre tags.`, 400);
  }

  return uniqueGenres;
}

function parseTextField(value, name, { required = false, min = 0, max }) {
  if (value === undefined && !required) return undefined;
  if (typeof value !== "string") {
    throw httpError(`${name} must be text.`, 400);
  }

  const text = value.trim();
  if (required && text.length < min) {
    throw httpError(`${name} must be at least ${min} characters.`, 400);
  }
  if (text.length > max) {
    throw httpError(`${name} must be ${max} characters or fewer.`, 400);
  }

  return text;
}

function getAudioFormat(file) {
  return file.originalname.split(".").pop().toLowerCase();
}

function getValidId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError("Demo not found.", 404);
  }
  return id;
}

export async function listDemos(request, response, next) {
  try {
    const page = Number(request.query.page || 1);
    const limit = Number(request.query.limit || 12);
    if (request.query.genre !== undefined && typeof request.query.genre !== "string") {
      throw httpError("Genre filter must be a single text value.", 400);
    }
    const genre = (request.query.genre || "").trim().toLowerCase();

    if (!Number.isInteger(page) || page < 1) {
      throw httpError("Page must be a positive integer.", 400);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
      throw httpError("Limit must be between 1 and 30.", 400);
    }
    if (genre.length > 32) {
      throw httpError("Genre filter must be 32 characters or fewer.", 400);
    }

    const activeOwners = await User.distinct("_id", { isActive: { $ne: false } });
    const filter = { owner: { $in: activeOwners } };
    if (genre) filter.genres = genre;
    const [items, total] = await Promise.all([
      Demo.find(filter)
        .populate("owner", "name photoUrl role location")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Demo.countDocuments(filter),
    ]);

    return response.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
}

export async function listOwnDemos(request, response, next) {
  try {
    const page = Number(request.query.page || 1);
    const limit = Number(request.query.limit || 12);

    if (!Number.isInteger(page) || page < 1) {
      throw httpError("Page must be a positive integer.", 400);
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
      throw httpError("Limit must be between 1 and 30.", 400);
    }

    const filter = { owner: request.user._id };
    const [items, total] = await Promise.all([
      Demo.find(filter)
        .populate("owner", "name photoUrl role location")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Demo.countDocuments(filter),
    ]);

    return response.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDemo(request, response, next) {
  try {
    const activeOwners = await User.distinct("_id", { isActive: { $ne: false } });
    const demo = await Demo.findOne({
      _id: getValidId(request.params.demoId),
      owner: { $in: activeOwners },
    }).populate(
      "owner",
      "name photoUrl role location",
    );
    if (!demo) throw httpError("Demo not found.", 404);
    return response.json({ demo });
  } catch (error) {
    return next(error);
  }
}

export async function createDemo(request, response, next) {
  let uploadedAudio;
  let persisted = false;
  try {
    const body = request.body || {};
    const title = parseTextField(body.title, "Title", {
      required: true,
      min: 2,
      max: 120,
    });
    const description = parseTextField(body.description || "", "Description", {
      max: 2000,
    });
    const genres = parseGenres(body.genres);

    uploadedAudio = await storeAudio(request.file, request.user._id);
    const demo = await Demo.create({
      owner: request.user._id,
      title,
      description,
      genres,
      audioUrl: uploadedAudio.audioUrl,
      audioStorageKey: uploadedAudio.audioStorageKey,
      audioFormat: getAudioFormat(request.file),
    });
    persisted = true;

    const populatedDemo = await demo.populate("owner", "name photoUrl role location");
    return response.status(201).json({ demo: populatedDemo });
  } catch (error) {
    if (!persisted && uploadedAudio?.audioStorageKey) {
      try {
        await deleteStoredAudio(uploadedAudio.audioStorageKey);
      } catch {
        console.error("Could not clean up an unlinked local audio upload.");
      }
    }
    return next(error);
  }
}

export async function updateDemo(request, response, next) {
  let uploadedAudio;
  let persisted = false;
  try {
    const body = request.body || {};
    const demo = await Demo.findOne({
      _id: getValidId(request.params.demoId),
      owner: request.user._id,
    });
    if (!demo) throw httpError("Demo not found.", 404);

    const updates = {};
    if (Object.hasOwn(body, "title")) {
      updates.title = parseTextField(body.title, "Title", {
        required: true,
        min: 2,
        max: 120,
      });
    }
    if (Object.hasOwn(body, "description")) {
      updates.description = parseTextField(body.description, "Description", {
        max: 2000,
      });
    }
    if (Object.hasOwn(body, "genres")) {
      updates.genres = parseGenres(body.genres);
    }
    if (request.file) {
      uploadedAudio = await storeAudio(request.file, request.user._id);
      updates.audioUrl = uploadedAudio.audioUrl;
      updates.audioStorageKey = uploadedAudio.audioStorageKey;
      updates.audioPublicId = "";
      updates.audioFormat = getAudioFormat(request.file);
    }

    const previousAudioPublicId = demo.audioPublicId;
    const previousAudioStorageKey = demo.audioStorageKey;
    demo.set(updates);
    await demo.save();
    persisted = true;

    if (uploadedAudio && (previousAudioStorageKey || previousAudioPublicId)) {
      try {
        await deleteDemoAudio({
          audioStorageKey: previousAudioStorageKey,
          audioPublicId: previousAudioPublicId,
        });
      } catch {
        console.error("Updated demo audio, but the previous file could not be removed.");
      }
    }

    const populatedDemo = await demo.populate("owner", "name photoUrl role location");
    return response.json({ demo: populatedDemo });
  } catch (error) {
    if (!persisted && uploadedAudio?.audioStorageKey) {
      try {
        await deleteStoredAudio(uploadedAudio.audioStorageKey);
      } catch {
        console.error("Could not clean up a failed replacement upload.");
      }
    }
    return next(error);
  }
}

export async function deleteDemo(request, response, next) {
  try {
    const demo = await Demo.findOne({
      _id: getValidId(request.params.demoId),
      owner: request.user._id,
    });
    if (!demo) throw httpError("Demo not found.", 404);

    await deleteDemoAudio(demo);
    await demo.deleteOne();
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
}
