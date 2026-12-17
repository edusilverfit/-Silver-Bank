import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import LandingPage from "./LandingPage";

describe("LandingPage", () => {
  test("apresenta a proposta do SilverBank e as cinco categorias de cartão", () => {
    render(<LandingPage onLogin={vi.fn()} onRegister={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: /o próximo passo da sua vida financeira/i }),
    ).toBeInTheDocument();

    for (const tier of [
      "Silver Classic",
      "Silver Gold",
      "Silver Platinum",
      "Silver Black",
      "Silver Diamond",
    ]) {
      expect(screen.getByRole("heading", { name: tier })).toBeInTheDocument();
    }

    expect(screen.getByText(/pelo menos 3 transações concluídas/i)).toBeInTheDocument();
    expect(screen.getAllByText("SILVER BANK")).toHaveLength(2);
    expect(screen.getAllByText("S").length).toBeGreaterThanOrEqual(2);
  });

  test("encaminha as ações de acesso e abertura de conta", () => {
    const onLogin = vi.fn();
    const onRegister = vi.fn();

    render(<LandingPage onLogin={onLogin} onRegister={onRegister} />);

    fireEvent.click(screen.getByRole("button", { name: "Acessar conta" }));
    fireEvent.click(screen.getAllByRole("button", { name: /abra sua conta/i })[0]);

    expect(onLogin).toHaveBeenCalledTimes(1);
    expect(onRegister).toHaveBeenCalledTimes(1);
  });
});
