import { Router } from "express";
import {
  deleteAdminComment,
  deleteAdminDemo,
  deleteAdminProject,
  listAdminComments,
  listAdminDemos,
  listAdminProjects,
  listAdminUsers,
  updateAdminUserStatus,
} from "../controllers/adminController.js";
import requireAdmin from "../middleware/requireAdmin.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/users", listAdminUsers);
router.patch("/users/:userId/status", updateAdminUserStatus);
router.get("/demos", listAdminDemos);
router.delete("/demos/:demoId", deleteAdminDemo);
router.get("/projects", listAdminProjects);
router.delete("/projects/:projectId", deleteAdminProject);
router.get("/comments", listAdminComments);
router.delete("/comments/:commentId", deleteAdminComment);

export default router;
