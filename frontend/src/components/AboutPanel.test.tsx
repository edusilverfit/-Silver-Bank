import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPanel from "./AboutPanel";

describe("AboutPanel", () => {
  it("renders the project story and its main milestones", () => {
    render(<AboutPanel />);

    expect(screen.getByRole("heading", { name: "Nossa história" })).toBeInTheDocument();
    expect(screen.getByText("Conheça a proposta por trás do SilverBank.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Uma experiência bancária digital, construída com tecnologia" })).toBeInTheDocument();
    expect(screen.getByText(/transferências, pagamentos via Pix e cartões virtuais/)).toBeInTheDocument();
    expect(screen.getByText(/mecanismos de idempotência/)).toBeInTheDocument();
    expect(screen.getByText(/infraestrutura de produção com banco de dados PostgreSQL/)).toBeInTheDocument();
    expect(screen.getByText(/SilverBank — um projeto em evolução/)).toBeInTheDocument();
  });
});
