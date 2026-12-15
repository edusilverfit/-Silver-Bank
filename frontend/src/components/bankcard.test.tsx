import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import BankCard from "./bankcard";

describe("BankCard", () => {
  test("exibe dados do cartão sem revelar o número completo", () => {
    render(
      <BankCard
        card={{
          lastFour: "1234",
          holderName: "Cliente Silver",
          expiryMonth: 5,
          expiryYear: 2030,
          status: "ACTIVE",
        }}
      />,
    );

    expect(screen.getByText("**** **** **** 1234")).toBeInTheDocument();
    expect(screen.getByText("Cliente Silver")).toBeInTheDocument();
    expect(screen.getByText("05/30")).toBeInTheDocument();
    expect(screen.getByText("ATIVO")).toBeInTheDocument();
    expect(screen.getByText("CARTÃO VIRTUAL")).toBeInTheDocument();
  });

  test("identifica cartão bloqueado", () => {
    render(
      <BankCard
        card={{
          lastFour: "9876",
          holderName: "Cliente Silver",
          expiryMonth: 12,
          expiryYear: 2031,
          status: "BLOCKED",
        }}
      />,
    );

    expect(screen.getByText("BLOQUEADO")).toBeInTheDocument();
    expect(screen.getByText("12/31")).toBeInTheDocument();
  });
});
