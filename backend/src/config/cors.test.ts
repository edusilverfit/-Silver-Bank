import { describe, expect, test } from "@jest/globals";
import { getAllowedOrigins } from "./cors.js";

describe("getAllowedOrigins", () => {
  test("uses the existing origins when no environment value is configured", () => {
    expect(getAllowedOrigins("")).toEqual([
      "http://localhost:5173",
      "https://frontend-eduardo-akere.vercel.app",
      "https://frontend-alpha-henna-bbpds6rrf9.vercel.app",
      "https://frontend-git-main-eduardo-akere.vercel.app",
    ]);
  });

  test("parses a comma-separated list and trims whitespace", () => {
    expect(
      getAllowedOrigins("https://silver-bank.example, https://www.silver-bank.example "),
    ).toEqual([
      "https://silver-bank.example",
      "https://www.silver-bank.example",
    ]);
  });

  test("ignores empty entries", () => {
    expect(getAllowedOrigins("https://silver-bank.example, ,")).toEqual([
      "https://silver-bank.example",
    ]);
  });
});
