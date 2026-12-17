import { useState } from "react";
import { apiRequest } from "../services/api";

type RefreshDashboard = () => Promise<void>;

interface UseTransferResult {
  transferAccount: string;
  setTransferAccount: (value: string) => void;
  transferAmount: string;
  setTransferAmount: (value: string) => void;
  transferLoading: boolean;
  transferMessage: string;
  transferError: string;
  handleTransfer: () => Promise<void>;
}

export function useTransfer(refreshDashboard: RefreshDashboard): UseTransferResult {
  const [transferAccount, setTransferAccount] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferMessage, setTransferMessage] = useState("");
  const [transferError, setTransferError] = useState("");

  async function handleTransfer(): Promise<void> {
    setTransferMessage("");
    setTransferError("");

    if (!/^\\d{8}$/.test(transferAccount)) {
      setTransferError("Informe um número de conta válido com 8 dígitos.");
      return;
    }

    if (
      !transferAmount ||
      !/^\\d+(\\.\\d{1,2})?$/.test(transferAmount) ||
      Number(transferAmount) <= 0
    ) {
      setTransferError("Informe um valor válido. Exemplo: 50.00");
      return;
    }

    try {
      setTransferLoading(true);
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão não encontrada. Faça login novamente.");
      }

      const result = await apiRequest(
        "/accounts/transfer",
        {
          method: "POST",
          body: JSON.stringify({
            destinationAccount: transferAccount,
            amount: transferAmount,
          }),
        },
        token,
      );

      setTransferMessage(
        result.message || "Transferência realizada com sucesso!",
      );
      setTransferAccount("");
      setTransferAmount("");
      await refreshDashboard();
    } catch (error) {
      setTransferError(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar a transferência.",
      );
    } finally {
      setTransferLoading(false);
    }
  }

  return {
    transferAccount,
    setTransferAccount,
    transferAmount,
    setTransferAmount,
    transferLoading,
    transferMessage,
    transferError,
    handleTransfer,
  };
}
