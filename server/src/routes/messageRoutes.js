import { Router } from "express";
import {
  listConversations,
  listMessages,
  startConversation,
} from "../controllers/messageController.js";
import requireAuth from "../middleware/requireAuth.js";

const router = Router();

router.use(requireAuth);
router.get("/conversations", listConversations);
router.post("/conversations", startConversation);
router.get("/conversations/:conversationId/messages", listMessages);

export default router;
