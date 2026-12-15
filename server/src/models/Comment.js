import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    demo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Demo",
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

commentSchema.index({ demo: 1, createdAt: 1 });

const Comment = mongoose.models.Comment || mongoose.model("Comment", commentSchema);

export default Comment;
