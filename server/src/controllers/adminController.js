import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Demo from "../models/Demo.js";
import Invite from "../models/Invite.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import { deleteDemoAudio } from "../config/localAudioStorage.js";

const ADMIN_PAGE_LIMIT = 12;

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validId(id, resourceName) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(`${resourceName} not found.`, 404);
  }
  return id;
}

function pagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || ADMIN_PAGE_LIMIT);
  if (!Number.isInteger(page) || page < 1) {
    throw httpError("Page must be a positive integer.", 400);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
    throw httpError("Limit must be between 1 and 30.", 400);
  }
  return { page, limit };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function sendPage(response, itemsQuery, countQuery, page, limit) {
  const [items, total] = await Promise.all([
    itemsQuery.skip((page - 1) * limit).limit(limit),
    countQuery,
  ]);
  return response.json({
    items,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

export async function listAdminUsers(request, response, next) {
  try {
    const { page, limit } = pagination(request.query);
    const query = request.query.q ?? "";
    if (typeof query !== "string" || query.length > 80) {
      throw httpError("Search text must be 80 characters or fewer.", 400);
    }

    const filter = query.trim()
      ? {
          $or: [
            { name: { $regex: escapeRegex(query.trim()), $options: "i" } },
            { email: { $regex: escapeRegex(query.trim()), $options: "i" } },
          ],
        }
      : {};

    return await sendPage(
      response,
      User.find(filter)
        .select("_id name email role location isActive isAdmin createdAt")
        .sort({ createdAt: -1, _id: -1 }),
      User.countDocuments(filter),
      page,
      limit,
    );
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminUserStatus(request, response, next) {
  try {
    const userId = validId(request.params.userId, "User");
    const { isActive } = request.body || {};
    if (typeof isActive !== "boolean") {
      throw httpError("Account status must be active or suspended.", 400);
    }
    if (userId === request.user._id.toString() && !isActive) {
      throw httpError("You cannot suspend your own administrator account.", 400);
    }

    const user = await User.findById(userId).select(
      "_id name email role location isActive isAdmin createdAt",
    );
    if (!user) throw httpError("User not found.", 404);
    if (user.isAdmin && !isActive) {
      throw httpError("Administrator accounts cannot be suspended here.", 409);
    }

    user.isActive = isActive;
    await user.save();

    if (!isActive) {
      request.app.get("io")?.in(`user:${user._id.toString()}`).disconnectSockets(true);
    }

    return response.json({ user });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminDemos(request, response, next) {
  try {
    const { page, limit } = pagination(request.query);
    const filter = {};
    return await sendPage(
      response,
      Demo.find(filter)
        .populate("owner", "name email role")
        .sort({ createdAt: -1, _id: -1 }),
      Demo.countDocuments(filter),
      page,
      limit,
    );
  } catch (error) {
    return next(error);
  }
}

export async function deleteAdminDemo(request, response, next) {
  try {
    const demo = await Demo.findById(validId(request.params.demoId, "Demo"));
    if (!demo) throw httpError("Demo not found.", 404);

    await deleteDemoAudio(demo);

    await Promise.all([
      Demo.deleteOne({ _id: demo._id }),
      Comment.deleteMany({ demo: demo._id }),
    ]);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export async function listAdminProjects(request, response, next) {
  try {
    const { page, limit } = pagination(request.query);
    const filter = {};
    return await sendPage(
      response,
      Project.find(filter)
        .populate("creator", "name email role")
        .sort({ createdAt: -1, _id: -1 }),
      Project.countDocuments(filter),
      page,
      limit,
    );
  } catch (error) {
    return next(error);
  }
}

export async function deleteAdminProject(request, response, next) {
  try {
    const projectId = validId(request.params.projectId, "Project");
    const project = await Project.findById(projectId);
    if (!project) throw httpError("Project not found.", 404);

    await Promise.all([
      Project.deleteOne({ _id: projectId }),
      Invite.deleteMany({ project: projectId }),
    ]);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export async function listAdminComments(request, response, next) {
  try {
    const { page, limit } = pagination(request.query);
    const filter = {};
    return await sendPage(
      response,
      Comment.find(filter)
        .populate("author", "name email")
        .populate("demo", "title")
        .sort({ createdAt: -1, _id: -1 }),
      Comment.countDocuments(filter),
      page,
      limit,
    );
  } catch (error) {
    return next(error);
  }
}

export async function deleteAdminComment(request, response, next) {
  try {
    const commentId = validId(request.params.commentId, "Comment");
    const result = await Comment.deleteOne({ _id: commentId });
    if (result.deletedCount === 0) throw httpError("Comment not found.", 404);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
}
