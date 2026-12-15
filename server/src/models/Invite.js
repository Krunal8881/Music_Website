import mongoose from "mongoose";

const inviteSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true },
);

inviteSchema.index({ recipient: 1, status: 1, createdAt: -1 });
inviteSchema.index(
  { project: 1, recipient: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } },
);

const Invite = mongoose.models.Invite || mongoose.model("Invite", inviteSchema);

export default Invite;
