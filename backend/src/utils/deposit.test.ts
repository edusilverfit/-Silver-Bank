import { describe, expect, test } from "@jest/globals";
import { validateDeposit } from "./deposit.js";

describe("validateDeposit", () => {
  test.each([0.01, 1, 100000])("aceita depósito válido: %s", (amount) => {
    expect(validateDeposit(amount)).toBe(true);
  });

  test.each([0, -1, 100000.01, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "rejeita depósito inválido: %s",
    (amount) => {
      expect(validateDeposit(amount)).toBe(false);
    },
  );
});
