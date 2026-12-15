import cookie from "cookie";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

const COOKIE_NAME = "soundstage_token";

function getError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export default function configureChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || "");
      const token = cookies[COOKIE_NAME];
      if (!token) return next(new Error("Authentication required."));

      const payload = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      });
      if (typeof payload !== "object" || typeof payload.sub !== "string") {
        return next(new Error("Invalid session."));
      }

      const user = await User.findById(payload.sub).select("_id isActive");
      if (!user || user.isActive === false) return next(new Error("Account is unavailable."));

      socket.data.userId = user._id.toString();
      return next();
    } catch {
      return next(new Error("Invalid or expired session."));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;
    socket.join(`user:${userId}`);

    socket.on("message:send", async (payload, acknowledge) => {
      const reply =
        typeof acknowledge === "function" ? acknowledge : () => {};

      try {
        if (
          !payload ||
          typeof payload.conversationId !== "string" ||
          !mongoose.isValidObjectId(payload.conversationId)
        ) {
          throw getError("Choose a valid conversation.");
        }
        if (
          typeof payload.body !== "string" ||
          payload.body.trim().length === 0 ||
          payload.body.length > 5000
        ) {
          throw getError("Message must be between 1 and 5000 characters.");
        }

        const conversation = await Conversation.findOne({
          _id: payload.conversationId,
          participants: userId,
        });
        if (!conversation) throw getError("Conversation not found.", 404);

        const recipientId = conversation.participants.find(
          (participant) => participant.toString() !== userId,
        );
        if (!recipientId) throw getError("Conversation recipient not found.", 404);
        const recipient = await User.findById(recipientId).select("isActive");
        if (!recipient || recipient.isActive === false) {
          throw getError("Conversation recipient is unavailable.", 404);
        }

        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          recipient: recipientId,
          body: payload.body.trim(),
        });
        let inboxWarning = "";
        try {
          await Conversation.updateOne(
            { _id: conversation._id },
            { $set: { lastMessageAt: message.createdAt } },
          );
        } catch (error) {
          console.error("Message was saved, but its conversation timestamp was not updated.", error);
          inboxWarning = "Message sent, but conversation ordering may be out of date.";
        }
        await message.populate("sender", "name photoUrl role");
        await conversation.populate("participants", "name photoUrl role location");

        const messageData = message.toObject();
        messageData.participants = conversation.participants;
        io.to(`user:${userId}`)
          .to(`user:${recipientId.toString()}`)
          .emit("message:new", messageData);
        reply({
          ok: true,
          messageId: message._id.toString(),
          warning: inboxWarning,
        });
      } catch (error) {
        if (error.status && error.status < 500) {
          reply({ ok: false, error: error.message });
          return;
        }
        console.error("Could not send a real-time message.", error);
        reply({ ok: false, error: "Unable to send this message." });
      }
    });
  });
}
