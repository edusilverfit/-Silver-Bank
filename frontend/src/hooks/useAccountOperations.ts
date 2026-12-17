import { useState } from "react";
import { apiRequest } from "../services/api";

type AccountOperation = "deposit" | "withdraw";
type RefreshDashboard = () => Promise<void>;

interface UseAccountOperationsResult {
  amount: string;
  setAmount: (value: string) => void;
  operationLoading: boolean;
  message: string;
  error: string;
  handleOperation: (type: AccountOperation) => Promise<void>;
}

export function useAccountOperations(
  refreshDashboard: RefreshDashboard,
): UseAccountOperationsResult {
  const [amount, setAmount] = useState("");
  const [operationLoading, setOperationLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleOperation(type: AccountOperation): Promise<void> {
    setMessage("");
    setError("");

    if (!amount || !/^\\d+(\\.\\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setError("Informe um valor válido. Exemplo: 150.00");
      return;
    }

    try {
      setOperationLoading(true);
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão não encontrada. Faça login novamente.");
      }

      const result = await apiRequest(
        `/accounts/${type}`,
        {
          method: "POST",
          body: JSON.stringify({ amount }),
        },
        token,
      );

      setMessage(
        result.message ||
          (type === "deposit"
            ? "Depósito realizado com sucesso!"
            : "Saque realizado com sucesso!"),
      );
      setAmount("");
      await refreshDashboard();
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : "Não foi possível realizar a operação.",
      );
    } finally {
      setOperationLoading(false);
    }
  }

  return {
    amount,
    setAmount,
    operationLoading,
    message,
    error,
    handleOperation,
  };
}
