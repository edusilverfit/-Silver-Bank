import { Router } from "express";
import { getCurrentUser } from "../controllers/userController.js";

import { authMiddleware } from "../middlewares/authMiddleware.js";

import {
  register,
  login,
  updateProfile,
  changePassword,
  requestPasswordReset,
  resetPassword,
} from "../controllers/authControllers.js";

import loginLimiter from "../middlewares/loginRateLimit.js";
import {
  forgotPasswordLimiter,
  resetPasswordLimiter,
} from "../middlewares/passwordRecoveryRateLimit.js";

const router = Router();

// Cadastro e login
router.post("/register", register);
router.post("/login", loginLimiter, login);

// Solicitar recuperação de senha
router.post("/forgot-password", forgotPasswordLimiter, requestPasswordReset);

// Redefinir senha utilizando token
router.post("/reset-password", resetPasswordLimiter, resetPassword);

// Atualizar perfil
router.put("/profile", authMiddleware, updateProfile);

// Alterar senha
router.put("/change-password", authMiddleware, changePassword);

// Consultar usuário autenticado
router.get("/me", authMiddleware, getCurrentUser);


export default router;
