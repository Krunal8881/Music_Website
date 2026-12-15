import { Router } from "express";
import {
  getOwnProfile,
  getPublicProfile,
  searchUsers,
  uploadOwnProfilePhoto,
  updateOwnProfile,
} from "../controllers/userController.js";
import requireAuth from "../middleware/requireAuth.js";
import uploadProfilePhoto from "../middleware/uploadProfilePhoto.js";

const router = Router();

router.get("/search", searchUsers);
router.get("/me", requireAuth, getOwnProfile);
router.post("/me/photo", requireAuth, uploadProfilePhoto, uploadOwnProfilePhoto);
router.patch("/me", requireAuth, updateOwnProfile);
router.get("/:userId", getPublicProfile);

export default router;
