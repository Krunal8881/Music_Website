import { Router } from "express";
import {
  createProject,
  getProject,
  inviteCollaborator,
  listInvites,
  listMyProjects,
  listProjects,
  respondToInvite,
  updateProject,
} from "../controllers/projectController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.get("/", listProjects);
router.get("/mine", requireAuth, listMyProjects);
router.get("/invites", requireAuth, listInvites);
router.patch("/invites/:inviteId", requireAuth, respondToInvite);
router.post("/", requireAuth, createProject);
router.get("/:projectId", getProject);
router.patch("/:projectId", requireAuth, updateProject);
router.post("/:projectId/invites", requireAuth, inviteCollaborator);

export default router;
