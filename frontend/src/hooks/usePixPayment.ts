import { useState } from "react";
import { apiRequest } from "../services/api";

type RefreshDashboard = () => Promise<void>;

interface UsePixPaymentResult {
  pixKey: string;
  setPixKey: (value: string) => void;
  pixAmount: string;
  setPixAmount: (value: string) => void;
  pixLoading: boolean;
  pixMessage: string;
  pixError: string;
  handlePix: () => Promise<void>;
}

export function usePixPayment(refreshDashboard: RefreshDashboard): UsePixPaymentResult {
  const [pixKey, setPixKey] = useState("");
  const [pixAmount, setPixAmount] = useState("");
  const [pixLoading, setPixLoading] = useState(false);
  const [pixMessage, setPixMessage] = useState("");
  const [pixError, setPixError] = useState("");

  async function handlePix(): Promise<void> {
    setPixMessage("");
    setPixError("");

    if (!pixKey.trim()) {
      setPixError("Informe a chave Pix do destinatário.");
      return;
    }

    if (
      !pixAmount ||
      !/^\\d+(\\.\\d{1,2})?$/.test(pixAmount) ||
      Number(pixAmount) <= 0
    ) {
      setPixError("Informe um valor válido. Exemplo: 30.00");
      return;
    }

    try {
      setPixLoading(true);
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão não encontrada. Faça login novamente.");
      }

      const result = await apiRequest(
        "/accounts/pix",
        {
          method: "POST",
          body: JSON.stringify({
            key: pixKey.trim(),
            amount: pixAmount,
          }),
        },
        token,
      );

      setPixMessage(result.message || "Pix realizado com sucesso!");
      setPixKey("");
      setPixAmount("");
      await refreshDashboard();
    } catch (error) {
      setPixError(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o Pix.",
      );
    } finally {
      setPixLoading(false);
    }
  }

  return {
    pixKey,
    setPixKey,
    pixAmount,
    setPixAmount,
    pixLoading,
    pixMessage,
    pixError,
    handlePix,
  };
}
