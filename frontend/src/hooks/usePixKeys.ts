import { useState } from "react";
import { apiRequest } from "../services/api";
import type { PixKey } from "../types/dashboard";

interface UsePixKeysResult {
  pixKeys: PixKey[];
  newPixKey: string;
  setNewPixKey: (value: string) => void;
  pixKeyType: string;
  setPixKeyType: (value: string) => void;
  pixKeyLoading: boolean;
  pixKeyMessage: string;
  pixKeyError: string;
  loadPixKeys: (token?: string) => Promise<void>;
  handleCreatePixKey: () => Promise<void>;
  handleDeletePixKey: (id: string) => Promise<void>;
}

export function usePixKeys(): UsePixKeysResult {
  const [pixKeys, setPixKeys] = useState<PixKey[]>([]);
  const [newPixKey, setNewPixKey] = useState("");
  const [pixKeyType, setPixKeyType] = useState("EMAIL");
  const [pixKeyLoading, setPixKeyLoading] = useState(false);
  const [pixKeyMessage, setPixKeyMessage] = useState("");
  const [pixKeyError, setPixKeyError] = useState("");

  async function getToken(providedToken?: string): Promise<string> {
    const token = providedToken ?? localStorage.getItem("silver_token");
    if (!token) {
      throw new Error("Sessão não encontrada. Faça login novamente.");
    }
    return token;
  }

  async function loadPixKeys(providedToken?: string): Promise<void> {
    const token = await getToken(providedToken);
    const result = await apiRequest("/accounts/pix-keys", {}, token);
    setPixKeys(result.pixKeys);
  }

  async function handleCreatePixKey(): Promise<void> {
    setPixKeyMessage("");
    setPixKeyError("");

    if (!newPixKey.trim()) {
      setPixKeyError("Informe uma chave Pix.");
      return;
    }

    try {
      setPixKeyLoading(true);
      const token = await getToken();
      const result = await apiRequest(
        "/accounts/pix-keys",
        {
          method: "POST",
          body: JSON.stringify({ type: pixKeyType, key: newPixKey.trim() }),
        },
        token,
      );

      setPixKeyMessage(result.message || "Chave Pix cadastrada com sucesso!");
      setNewPixKey("");
      await loadPixKeys(token);
    } catch (error) {
      setPixKeyError(
        error instanceof Error
          ? error.message
          : "Não foi possível cadastrar a chave Pix.",
      );
    } finally {
      setPixKeyLoading(false);
    }
  }

  async function handleDeletePixKey(id: string): Promise<void> {
    setPixKeyMessage("");
    setPixKeyError("");

    if (!window.confirm("Tem certeza que deseja excluir esta chave Pix?")) {
      return;
    }

    try {
      setPixKeyLoading(true);
      const token = await getToken();
      const result = await apiRequest(
        `/accounts/pix-keys/${id}`,
        { method: "DELETE" },
        token,
      );

      setPixKeyMessage(result.message || "Chave Pix excluída com sucesso!");
      await loadPixKeys(token);
    } catch (error) {
      setPixKeyError(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a chave Pix.",
      );
    } finally {
      setPixKeyLoading(false);
    }
  }

  return {
    pixKeys,
    newPixKey,
    setNewPixKey,
    pixKeyType,
    setPixKeyType,
    pixKeyLoading,
    pixKeyMessage,
    pixKeyError,
    loadPixKeys,
    handleCreatePixKey,
    handleDeletePixKey,
  };
}
