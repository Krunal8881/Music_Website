import mongoose from "mongoose";
import Invite from "../models/Invite.js";
import Project from "../models/Project.js";
import User from "../models/User.js";

const PROJECT_TYPES = ["recording", "production"];
const PROJECT_STATUSES = ["recruiting", "in_progress", "completed"];

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseText(value, field, { required = false, min = 0, max }) {
  if (typeof value !== "string") {
    if (value === undefined && !required) return undefined;
    throw httpError(`${field} must be text.`, 400);
  }
  const text = value.trim();
  if (required && text.length < min) {
    throw httpError(`${field} must be at least ${min} characters.`, 400);
  }
  if (text.length > max) {
    throw httpError(`${field} must be ${max} characters or fewer.`, 400);
  }
  return text;
}

function parseList(value, field, maxItems, maxLength, lowercase = false) {
  if (value === undefined || value === null || value === "") return [];
  const values = Array.isArray(value) ? value : [value];
  if (values.some((item) => typeof item !== "string")) {
    throw httpError(`${field} must contain text values.`, 400);
  }

  const items = values
    .flatMap((item) => item.split(","))
    .map((item) => {
      const trimmed = item.trim();
      return lowercase ? trimmed.toLowerCase() : trimmed;
    })
    .filter(Boolean);

  if (items.length > maxItems || items.some((item) => item.length > maxLength)) {
    throw httpError(`${field} has too many or too-long values.`, 400);
  }
  return [...new Set(items)];
}

function validId(id, resourceName) {
  if (!mongoose.isValidObjectId(id)) {
    throw httpError(`${resourceName} not found.`, 404);
  }
  return id;
}

function validatePagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 12);
  if (!Number.isInteger(page) || page < 1) {
    throw httpError("Page must be a positive integer.", 400);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 30) {
    throw httpError("Limit must be between 1 and 30.", 400);
  }
  return { page, limit };
}

export async function listProjects(request, response, next) {
  try {
    const { page, limit } = validatePagination(request.query);
    const { type = "", status = "", genre = "" } = request.query;
    if ([type, status, genre].some((value) => typeof value !== "string")) {
      throw httpError("Project filters must be single text values.", 400);
    }
    if (type && !PROJECT_TYPES.includes(type)) {
      throw httpError("Project type must be recording or production.", 400);
    }
    if (status && !PROJECT_STATUSES.includes(status)) {
      throw httpError("Select a valid project status.", 400);
    }
    if (genre.length > 32) throw httpError("Genre filter is too long.", 400);

    const activeCreators = await User.distinct("_id", { isActive: { $ne: false } });
    const filter = { creator: { $in: activeCreators } };
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (genre.trim()) filter.genres = genre.trim().toLowerCase();

    const [items, total] = await Promise.all([
      Project.find(filter)
        .populate("creator", "name photoUrl role location")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Project.countDocuments(filter),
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

export async function listMyProjects(request, response, next) {
  try {
    const { page, limit } = validatePagination(request.query);
    const filter = {
      $or: [{ creator: request.user._id }, { "members.user": request.user._id }],
    };
    const [items, total] = await Promise.all([
      Project.find(filter)
        .populate("creator", "name photoUrl role location")
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Project.countDocuments(filter),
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

export async function getProject(request, response, next) {
  try {
    const activeCreators = await User.distinct("_id", { isActive: { $ne: false } });
    const project = await Project.findOne({
      _id: validId(request.params.projectId, "Project"),
      creator: { $in: activeCreators },
    })
      .populate("creator", "name photoUrl role location")
      .populate("members.user", "name photoUrl role location");
    if (!project) throw httpError("Project not found.", 404);
    return response.json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function createProject(request, response, next) {
  try {
    const body = request.body || {};
    const title = parseText(body.title, "Title", {
      required: true,
      min: 2,
      max: 120,
    });
    const description = parseText(body.description, "Description", {
      required: true,
      min: 10,
      max: 3000,
    });
    if (typeof body.type !== "string" || !PROJECT_TYPES.includes(body.type)) {
      throw httpError("Project type must be recording or production.", 400);
    }

    const project = await Project.create({
      creator: request.user._id,
      title,
      description,
      type: body.type,
      genres: parseList(body.genres, "Genres", 10, 32, true),
      rolesNeeded: parseList(body.rolesNeeded, "Roles needed", 20, 80),
      members: [{ user: request.user._id, role: request.user.role }],
    });

    await project.populate("creator", "name photoUrl role location");
    return response.status(201).json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function updateProject(request, response, next) {
  try {
    const project = await Project.findOne({
      _id: validId(request.params.projectId, "Project"),
      creator: request.user._id,
    });
    if (!project) throw httpError("Project not found.", 404);

    const body = request.body || {};
    const updates = {};
    if (Object.hasOwn(body, "title")) {
      updates.title = parseText(body.title, "Title", {
        required: true,
        min: 2,
        max: 120,
      });
    }
    if (Object.hasOwn(body, "description")) {
      updates.description = parseText(body.description, "Description", {
        required: true,
        min: 10,
        max: 3000,
      });
    }
    if (Object.hasOwn(body, "type")) {
      if (typeof body.type !== "string" || !PROJECT_TYPES.includes(body.type)) {
        throw httpError("Project type must be recording or production.", 400);
      }
      updates.type = body.type;
    }
    if (Object.hasOwn(body, "status")) {
      if (typeof body.status !== "string" || !PROJECT_STATUSES.includes(body.status)) {
        throw httpError("Select a valid project status.", 400);
      }
      updates.status = body.status;
    }
    if (Object.hasOwn(body, "genres")) {
      updates.genres = parseList(body.genres, "Genres", 10, 32, true);
    }
    if (Object.hasOwn(body, "rolesNeeded")) {
      updates.rolesNeeded = parseList(body.rolesNeeded, "Roles needed", 20, 80);
    }

    project.set(updates);
    await project.save();
    await project.populate("creator", "name photoUrl role location");
    return response.json({ project });
  } catch (error) {
    return next(error);
  }
}

export async function inviteCollaborator(request, response, next) {
  try {
    const project = await Project.findOne({
      _id: validId(request.params.projectId, "Project"),
      creator: request.user._id,
    });
    if (!project) throw httpError("Project not found.", 404);
    if (project.status !== "recruiting") {
      throw httpError("This project is no longer accepting invitations.", 409);
    }

    const { recipientId, message = "" } = request.body || {};
    if (typeof recipientId !== "string" || !mongoose.isValidObjectId(recipientId)) {
      throw httpError("Choose a valid musician to invite.", 400);
    }
    const recipient = await User.findById(recipientId).select("name role");
    if (!recipient) throw httpError("Musician not found.", 404);
    if (recipient._id.equals(request.user._id)) {
      throw httpError("You cannot invite yourself.", 400);
    }
    if (project.members.some((member) => member.user.equals(recipient._id))) {
      throw httpError("This musician is already a project member.", 409);
    }

    const invitationMessage = parseText(message, "Message", { max: 1000 });
    const invite = await Invite.create({
      project: project._id,
      sender: request.user._id,
      recipient: recipient._id,
      message: invitationMessage,
    });
    await invite.populate([
      { path: "project", select: "title type status" },
      { path: "sender", select: "name photoUrl role" },
      { path: "recipient", select: "name photoUrl role" },
    ]);
    return response.status(201).json({ invite });
  } catch (error) {
    if (error.code === 11000) {
      return next(httpError("An active invitation already exists for this musician.", 409));
    }
    return next(error);
  }
}

export async function listInvites(request, response, next) {
  try {
    const scope = request.query.scope || "received";
    if (!["received", "sent"].includes(scope)) {
      throw httpError("Invite scope must be received or sent.", 400);
    }
    const filter =
      scope === "sent"
        ? { sender: request.user._id }
        : { recipient: request.user._id };
    if (request.query.status) {
      if (!["pending", "accepted", "rejected"].includes(request.query.status)) {
        throw httpError("Select a valid invite status.", 400);
      }
      filter.status = request.query.status;
    }

    const invites = await Invite.find(filter)
      .populate("project", "title type status genres")
      .populate("sender", "name photoUrl role")
      .populate("recipient", "name photoUrl role")
      .sort({ createdAt: -1 });
    return response.json({ invites });
  } catch (error) {
    return next(error);
  }
}

export async function respondToInvite(request, response, next) {
  try {
    const inviteId = validId(request.params.inviteId, "Invitation");
    const { status } = request.body || {};
    if (!["accepted", "rejected"].includes(status)) {
      throw httpError("Invite response must be accepted or rejected.", 400);
    }

    let invite = await Invite.findOne({
      _id: inviteId,
      recipient: request.user._id,
      status: "pending",
    });
    if (!invite) throw httpError("Pending invitation not found.", 404);

    let project;
    let alreadyMember = false;
    if (status === "accepted") {
      project = await Project.findById(invite.project);
      if (!project) throw httpError("Project not found.", 404);
      alreadyMember = project.members.some((member) =>
        member.user.equals(request.user._id),
      );
      if (!alreadyMember && project.status !== "recruiting") {
        throw httpError("This project is no longer accepting members.", 409);
      }
    }

    invite = await Invite.findOneAndUpdate(
      {
        _id: invite._id,
        recipient: request.user._id,
        status: "pending",
      },
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!invite) {
      throw httpError("This invitation has already been answered.", 409);
    }

    if (status === "accepted") {
      if (!alreadyMember) {
        try {
          const updated = await Project.updateOne(
            {
              _id: project._id,
              status: "recruiting",
              "members.user": { $ne: request.user._id },
            },
            {
              $push: {
                members: { user: request.user._id, role: request.user.role },
              },
            },
          );

          if (updated.modifiedCount === 0) {
            const currentProject = await Project.findById(project._id);
            const joined = currentProject?.members.some((member) =>
              member.user.equals(request.user._id),
            );
            if (!joined) {
              throw httpError("The project changed before you could join.", 409);
            }
          }
        } catch (error) {
          const currentProject = await Project.findById(project._id);
          const joined = currentProject?.members.some((member) =>
            member.user.equals(request.user._id),
          );
          if (!joined) {
            await Invite.updateOne(
              { _id: invite._id, status: "accepted" },
              {
                $set: {
                  status:
                    currentProject?.status === "recruiting"
                      ? "pending"
                      : "rejected",
                },
              },
            );
          }
          throw error;
        }
      }
    }

    await invite.populate([
      { path: "project", select: "title type status" },
      { path: "sender", select: "name photoUrl role" },
      { path: "recipient", select: "name photoUrl role" },
    ]);
    return response.json({ invite });
  } catch (error) {
    return next(error);
  }
}
