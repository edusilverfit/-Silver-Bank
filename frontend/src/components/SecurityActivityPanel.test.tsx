import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SecurityActivityPanel from "./SecurityActivityPanel";
import type { SecurityActivity } from "../types/dashboard";

const activity: SecurityActivity = {
  id: "activity-1",
  type: "PASSWORD_CHANGED",
  description: "A senha da conta foi alterada.",
  createdAt: "2026-12-15T10:00:00.000Z",
  userId: "user-1",
};

describe("SecurityActivityPanel", () => {
  it("renders the activity history", () => {
    render(<SecurityActivityPanel activities={[activity]} loading={false} error="" />);
    expect(screen.getByRole("heading", { name: "Central de Segurança" })).toBeInTheDocument();
    expect(screen.getByText("PASSWORD CHANGED")).toBeInTheDocument();
    expect(screen.getByText(activity.description)).toBeInTheDocument();
  });

  it("shows loading feedback", () => {
    render(<SecurityActivityPanel activities={[]} loading error="" />);
    expect(screen.getByText("Carregando atividades de segurança...")).toBeInTheDocument();
  });

  it("shows accessible error feedback", () => {
    render(<SecurityActivityPanel activities={[]} loading={false} error="Falha ao carregar." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar.");
  });

  it("shows the empty state", () => {
    render(<SecurityActivityPanel activities={[]} loading={false} error="" />);
    expect(screen.getByText("Nenhuma atividade registrada")).toBeInTheDocument();
  });

  it("uses the fallback icon for unknown activity types", () => {
    render(<SecurityActivityPanel activities={[{ ...activity, type: "SESSION_RENEWED" }]} loading={false} error="" />);
    expect(screen.getByText("SESSION RENEWED")).toBeInTheDocument();
    expect(screen.getByText("•")).toBeInTheDocument();
  });
});
