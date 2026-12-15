import { describe, expect, test } from "@jest/globals";
import { validateWithdraw } from "./withdraw.js";

describe("validateWithdraw", () => {
  test.each([
    [1, 1],
    [50, 100],
    [10000, 10000],
  ])("aceita saque de %s com saldo %s", (amount, balance) => {
    expect(validateWithdraw(amount, balance)).toBe(true);
  });

  test.each([
    [0, 100],
    [-1, 100],
    [10001, 20000],
    [101, 100],
    [1, -1],
    [Number.NaN, 100],
    [100, Number.NaN],
    [Number.POSITIVE_INFINITY, 100],
    [1, Number.POSITIVE_INFINITY],
  ])("rejeita saque de %s com saldo %s", (amount, balance) => {
    expect(validateWithdraw(amount, balance)).toBe(false);
  });
});
