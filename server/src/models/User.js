import mongoose from "mongoose";

export const USER_ROLES = [
  "singer",
  "guitarist",
  "bassist",
  "drummer",
  "producer",
  "songwriter",
  "engineer",
  "keyboardist",
  "other",
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    isAdmin: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 2048,
    },
    bio: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "other",
    },
    skills: {
      type: [{ type: String, trim: true, maxlength: 40 }],
      default: [],
    },
    genres: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 32 }],
      default: [],
    },
    location: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, genres: 1, location: 1 });
userSchema.index({ name: "text", bio: "text", skills: "text" });

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
