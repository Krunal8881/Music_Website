import { Router } from "express";
import {
  createDemo,
  deleteDemo,
  getDemo,
  listDemos,
  listOwnDemos,
  updateDemo,
} from "../controllers/demoController.js";
import {
  createDemoComment,
  deleteDemoComment,
  listDemoComments,
} from "../controllers/commentController.js";
import requireAuth from "../middleware/requireAuth.js";
import uploadAudioFile, {
  uploadAudioIfPresent,
} from "../middleware/uploadAudio.js";

const router = Router();

router.get("/:demoId/comments", listDemoComments);
router.post("/:demoId/comments", requireAuth, createDemoComment);
router.delete("/:demoId/comments/:commentId", requireAuth, deleteDemoComment);
router.get("/mine", requireAuth, listOwnDemos);
router.get("/", listDemos);
router.get("/:demoId", getDemo);
router.post("/", requireAuth, uploadAudioFile, createDemo);
router.patch("/:demoId", requireAuth, uploadAudioIfPresent, updateDemo);
router.delete("/:demoId", requireAuth, deleteDemo);

export default router;
