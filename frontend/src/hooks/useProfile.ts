import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import type { User } from "../types/dashboard";

interface UseProfileResult {
  profileName: string;
  setProfileName: (value: string) => void;
  profileEmail: string;
  setProfileEmail: (value: string) => void;
  profileLoading: boolean;
  profileMessage: string;
  profileError: string;
  handleUpdateProfile: () => Promise<void>;
}

export function useProfile(
  user: User | null,
  onUserUpdated: (user: User) => void,
): UseProfileResult {
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfileEmail(user.email);
    }
  }, [user]);

  async function handleUpdateProfile(): Promise<void> {
    setProfileMessage("");
    setProfileError("");

    if (!profileName.trim() || !profileEmail.trim()) {
      setProfileError("Preencha todos os campos.");
      return;
    }

    try {
      setProfileLoading(true);
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const result = await apiRequest(
        "/auth/profile",
        {
          method: "PUT",
          body: JSON.stringify({
            name: profileName,
            email: profileEmail,
          }),
        },
        token,
      );

      onUserUpdated(result.user);
      setProfileMessage(result.message || "Perfil atualizado com sucesso!");
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "Erro ao atualizar perfil.",
      );
    } finally {
      setProfileLoading(false);
    }
  }

  return {
    profileName,
    setProfileName,
    profileEmail,
    setProfileEmail,
    profileLoading,
    profileMessage,
    profileError,
    handleUpdateProfile,
  };
}
