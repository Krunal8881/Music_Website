import mongoose from "mongoose";

const demoSchema = new mongoose.Schema(
  {
    owner: {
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
      trim: true,
      default: "",
      maxlength: 2000,
    },
    audioUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    audioStorageKey: {
      type: String,
      trim: true,
      default: "",
      maxlength: 255,
    },
    audioPublicId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 255,
    },
    audioFormat: {
      type: String,
      enum: ["mp3", "wav"],
      required: true,
    },
    genres: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 32 }],
      default: [],
    },
  },
  { timestamps: true },
);

demoSchema.index({ createdAt: -1 });
demoSchema.index({ genres: 1, createdAt: -1 });
demoSchema.index({ title: "text", description: "text" });

const Demo = mongoose.models.Demo || mongoose.model("Demo", demoSchema);

export default Demo;
