import { useState } from "react";
import { apiRequest } from "../services/api";
import type { SecurityActivity } from "../types/dashboard";

interface UseSecurityActivitiesResult {
  securityActivities: SecurityActivity[];
  securityLoading: boolean;
  securityError: string;
  loadSecurityActivities: () => Promise<void>;
}

export function useSecurityActivities(): UseSecurityActivitiesResult {
  const [securityActivities, setSecurityActivities] = useState<SecurityActivity[]>([]);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState("");

  async function loadSecurityActivities(): Promise<void> {
    setSecurityError("");
    setSecurityLoading(true);

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const result = await apiRequest("/security-activities", {}, token);
      setSecurityActivities(result.activities);
    } catch (error) {
      setSecurityError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar o histórico de segurança.",
      );
    } finally {
      setSecurityLoading(false);
    }
  }

  return {
    securityActivities,
    securityLoading,
    securityError,
    loadSecurityActivities,
  };
}
