import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Demo from "../models/Demo.js";
import User from "../models/User.js";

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

function validatePagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  if (!Number.isInteger(page) || page < 1) {
    throw httpError("Page must be a positive integer.", 400);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw httpError("Limit must be between 1 and 50.", 400);
  }
  return { page, limit };
}

export async function listDemoComments(request, response, next) {
  try {
    const demoId = validId(request.params.demoId, "Demo");
    const { page, limit } = validatePagination(request.query);
    const activeOwners = await User.distinct("_id", { isActive: { $ne: false } });
    if (!(await Demo.exists({ _id: demoId, owner: { $in: activeOwners } }))) {
      throw httpError("Demo not found.", 404);
    }

    const filter = { demo: demoId };
    const [items, total] = await Promise.all([
      Comment.find(filter)
        .populate("author", "name photoUrl role")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Comment.countDocuments(filter),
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

export async function createDemoComment(request, response, next) {
  try {
    const demoId = validId(request.params.demoId, "Demo");
    const { body } = request.body || {};
    if (typeof body !== "string" || body.trim().length === 0 || body.length > 1000) {
      throw httpError("Comment must be between 1 and 1000 characters.", 400);
    }
    const activeOwners = await User.distinct("_id", { isActive: { $ne: false } });
    if (!(await Demo.exists({ _id: demoId, owner: { $in: activeOwners } }))) {
      throw httpError("Demo not found.", 404);
    }

    const comment = await Comment.create({
      demo: demoId,
      author: request.user._id,
      body: body.trim(),
    });
    await comment.populate("author", "name photoUrl role");
    return response.status(201).json({ comment });
  } catch (error) {
    return next(error);
  }
}

export async function deleteDemoComment(request, response, next) {
  try {
    const demoId = validId(request.params.demoId, "Demo");
    const commentId = validId(request.params.commentId, "Comment");
    const comment = await Comment.findOneAndDelete({
      _id: commentId,
      demo: demoId,
      author: request.user._id,
    });
    if (!comment) throw httpError("Comment not found.", 404);
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
}
