import mongoose from "mongoose";

const projectMemberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    type: {
      type: String,
      enum: ["recording", "production"],
      required: true,
    },
    status: {
      type: String,
      enum: ["recruiting", "in_progress", "completed"],
      default: "recruiting",
    },
    genres: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 32 }],
      default: [],
    },
    rolesNeeded: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },
    members: {
      type: [projectMemberSchema],
      default: [],
    },
  },
  { timestamps: true },
);

projectSchema.index({ status: 1, createdAt: -1 });
projectSchema.index({ "members.user": 1 });
projectSchema.index({ genres: 1, status: 1 });

const Project = mongoose.models.Project || mongoose.model("Project", projectSchema);

export default Project;
