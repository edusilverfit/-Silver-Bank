import { Router } from "express";
import { createAccount, getAccount } from "../controllers/accountController.js";
import {
  deposit,
  withdraw,
  sendPix,
  transfer,
} from "../controllers/accountTransactionController.js";
import accountStatementRoutes from "./accountStatementRoutes.js";
import pixKeyRoutes from "./pixKeyRoutes.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = Router();

// Gerenciamento da conta bancária
router.post("/", authMiddleware, createAccount);
router.get("/", authMiddleware, getAccount);

router.use(accountStatementRoutes);
router.use(pixKeyRoutes);

// Operações financeiras
router.post("/deposit", authMiddleware, deposit);
router.post("/withdraw", authMiddleware, withdraw);
router.post("/pix", authMiddleware, sendPix);
router.post("/transfer", authMiddleware, transfer);

export default router;
