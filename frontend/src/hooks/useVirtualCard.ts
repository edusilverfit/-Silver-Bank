import { useState } from "react";
import { apiRequest } from "../services/api";
import type { VirtualCard } from "../types/dashboard";

interface UseVirtualCardResult {
  virtualCard: VirtualCard | null;
  virtualCardLoading: boolean;
  virtualCardError: string;
  virtualCardActionLoading: boolean;
  virtualCardMessage: string;
  loadVirtualCard: () => Promise<void>;
  handleToggleVirtualCard: () => Promise<void>;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useVirtualCard(): UseVirtualCardResult {
  const [virtualCard, setVirtualCard] = useState<VirtualCard | null>(null);
  const [virtualCardLoading, setVirtualCardLoading] = useState(true);
  const [virtualCardError, setVirtualCardError] = useState("");
  const [virtualCardActionLoading, setVirtualCardActionLoading] = useState(false);
  const [virtualCardMessage, setVirtualCardMessage] = useState("");

  async function loadVirtualCard(): Promise<void> {
    setVirtualCardLoading(true);
    setVirtualCardError("");

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const result = await apiRequest("/virtual-card", {}, token);
      setVirtualCard(result.card);
    } catch (error) {
      setVirtualCardError(
        getErrorMessage(error, "Não foi possível carregar o cartão virtual."),
      );
    } finally {
      setVirtualCardLoading(false);
    }
  }

  async function handleToggleVirtualCard(): Promise<void> {
    if (!virtualCard) return;

    setVirtualCardActionLoading(true);
    setVirtualCardMessage("");
    setVirtualCardError("");

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const isBlocking = virtualCard.status === "ACTIVE";
      const endpoint = isBlocking
        ? "/virtual-card/block"
        : "/virtual-card/unblock";

      const result = await apiRequest(
        endpoint,
        { method: "PATCH" },
        token,
      );

      setVirtualCard(result.card);
      setVirtualCardMessage(
        isBlocking
          ? "Cartão virtual bloqueado com sucesso."
          : "Cartão virtual desbloqueado com sucesso.",
      );
    } catch (error) {
      setVirtualCardError(
        getErrorMessage(error, "Não foi possível atualizar o cartão virtual."),
      );
    } finally {
      setVirtualCardActionLoading(false);
    }
  }

  return {
    virtualCard,
    virtualCardLoading,
    virtualCardError,
    virtualCardActionLoading,
    virtualCardMessage,
    loadVirtualCard,
    handleToggleVirtualCard,
  };
}
