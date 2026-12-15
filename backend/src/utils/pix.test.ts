import { describe, expect, test } from "@jest/globals";
import { validatePix } from "./pix.js";

describe("validatePix", () => {
  test.each([
    [0.01, 1, "account-1", "account-2"],
    [500, 500, "account-1", "account-2"],
    [20000, 25000, "account-1", "account-2"],
  ])(
    "aceita Pix de %s entre contas diferentes",
    (amount: number, balance: number, sender: string, recipient: string) => {
      expect(validatePix(amount, balance, sender, recipient)).toBe(true);
    },
  );

  test.each([
    [0, 100, "account-1", "account-2"],
    [-1, 100, "account-1", "account-2"],
    [20000.01, 30000, "account-1", "account-2"],
    [101, 100, "account-1", "account-2"],
    [1, -1, "account-1", "account-2"],
    [1, 100, "account-1", "account-1"],
    [Number.NaN, 100, "account-1", "account-2"],
    [1, Number.NaN, "account-1", "account-2"],
    [Number.POSITIVE_INFINITY, 100, "account-1", "account-2"],
  ])(
    "rejeita Pix inválido de %s",
    (amount: number, balance: number, sender: string, recipient: string) => {
      expect(validatePix(amount, balance, sender, recipient)).toBe(false);
    },
  );
});
