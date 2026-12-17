import { useState } from "react";
import { apiRequest } from "../services/api";

interface UseChangePasswordResult {
  currentPassword: string;
  setCurrentPassword: (value: string) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  passwordLoading: boolean;
  passwordMessage: string;
  passwordError: string;
  handleChangePassword: () => Promise<void>;
}

export function useChangePassword(): UseChangePasswordResult {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  async function handleChangePassword(): Promise<void> {
    setPasswordMessage("");
    setPasswordError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Preencha todos os campos de senha.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("A confirmação da nova senha não corresponde.");
      return;
    }

    try {
      setPasswordLoading(true);
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const result = await apiRequest(
        "/auth/change-password",
        {
          method: "PUT",
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        token,
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(result.message || "Senha alterada com sucesso!");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Erro ao alterar a senha.",
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  return {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    passwordLoading,
    passwordMessage,
    passwordError,
    handleChangePassword,
  };
}
