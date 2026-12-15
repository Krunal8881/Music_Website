import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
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
  const limit = Number(query.limit || 30);
  if (!Number.isInteger(page) || page < 1) {
    throw httpError("Page must be a positive integer.", 400);
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw httpError("Limit must be between 1 and 50.", 400);
  }
  return { page, limit };
}

function getPairKey(firstId, secondId) {
  return [firstId.toString(), secondId.toString()].sort().join(":");
}

async function populateParticipants(conversation) {
  await conversation.populate("participants", "name photoUrl role location");
  return conversation;
}

export async function listConversations(request, response, next) {
  try {
    const conversations = await Conversation.find({
      participants: request.user._id,
    })
      .populate("participants", "name photoUrl role location")
      .sort({ lastMessageAt: -1 });

    return response.json({ conversations });
  } catch (error) {
    return next(error);
  }
}

export async function startConversation(request, response, next) {
  try {
    const { recipientId } = request.body || {};
    if (typeof recipientId !== "string" || !mongoose.isValidObjectId(recipientId)) {
      throw httpError("Choose a valid musician to message.", 400);
    }

    const recipient = await User.findById(recipientId).select("_id");
    if (!recipient) throw httpError("Musician not found.", 404);
    if (recipient._id.equals(request.user._id)) {
      throw httpError("You cannot start a conversation with yourself.", 400);
    }

    const participants = [request.user._id, recipient._id].sort((a, b) =>
      a.toString().localeCompare(b.toString()),
    );
    const pairKey = getPairKey(participants[0], participants[1]);
    let conversation = await Conversation.findOne({ pairKey });

    if (!conversation) {
      try {
        conversation = await Conversation.create({ participants, pairKey });
      } catch (error) {
        if (error.code !== 11000) throw error;
        conversation = await Conversation.findOne({ pairKey });
        if (!conversation) throw error;
      }
    }

    await populateParticipants(conversation);
    return response.status(201).json({ conversation });
  } catch (error) {
    return next(error);
  }
}

export async function listMessages(request, response, next) {
  try {
    const conversationId = validId(
      request.params.conversationId,
      "Conversation",
    );
    const { page, limit } = validatePagination(request.query);
    const conversation = await Conversation.exists({
      _id: conversationId,
      participants: request.user._id,
    });
    if (!conversation) throw httpError("Conversation not found.", 404);

    const filter = { conversation: conversationId };
    const [items, total] = await Promise.all([
      Message.find(filter)
        .populate("sender", "name photoUrl role")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Message.countDocuments(filter),
    ]);

    return response.json({
      items: items.reverse(),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
}
