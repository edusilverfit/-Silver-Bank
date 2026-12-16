import { describe, expect, test } from "@jest/globals";
import { formatCurrencyBRL } from "./currency.js";

const currencyCases: Array<[number, string]> = [
  [0, "R$\u00a00,00"],
  [1, "R$\u00a01,00"],
  [1234.56, "R$\u00a01.234,56"],
  [-10.5, "-R$\u00a010,50"],
];

describe("formatCurrencyBRL", () => {
  test.each(currencyCases)("formata %s em reais", (value, expected) => {
    expect(formatCurrencyBRL(value)).toBe(expected);
  });
});
