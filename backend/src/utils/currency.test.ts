import { describe, expect, test } from "@jest/globals";
import { formatCurrencyBRL } from "./currency.js";

describe("formatCurrencyBRL", () => {
  test.each([
    [0, "R$ 0,00"],
    [1, "R$ 1,00"],
    [1234.56, "R$ 1.234,56"],
    [-10.5, "-R$ 10,50"],
  ])("formata %s em reais", (value, expected) => {
    expect(formatCurrencyBRL(value)).toBe(expected);
  });
});
