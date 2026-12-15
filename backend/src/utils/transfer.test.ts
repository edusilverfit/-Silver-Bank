import { describe, expect, test } from "@jest/globals";
import { validateTransfer } from "./transfer.js";

describe("validateTransfer", () => {
  test.each([
    [0.01, 1],
    [125.5, 200],
    [50000, 50000],
  ])("aceita transferência de %s com saldo %s", (amount, balance) => {
    expect(validateTransfer(amount, balance)).toBe(true);
  });

  test.each([
    [0, 100],
    [-1, 100],
    [50000.01, 60000],
    [100.001, 200],
    [101, 100],
    [1, -1],
    [Number.NaN, 100],
    [100, Number.NaN],
    [Number.POSITIVE_INFINITY, 100],
  ])("rejeita transferência de %s com saldo %s", (amount, balance) => {
    expect(validateTransfer(amount, balance)).toBe(false);
  });
});
