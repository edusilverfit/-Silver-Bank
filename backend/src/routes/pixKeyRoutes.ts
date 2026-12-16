import { Router } from "express";
import {
  createPixKey,
  deletePixKey,
  getPixKeys,
} from "../controllers/pixKeyController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/pix-keys", authMiddleware, createPixKey);
router.get("/pix-keys", authMiddleware, getPixKeys);
router.delete("/pix-keys/:id", authMiddleware, deletePixKey);

export default router;
