import { describe, expect, test } from "@jest/globals";
import { getAllowedOrigins, isAllowedOrigin } from "./cors.js";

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

describe("isAllowedOrigin", () => {
  test("allows configured origins", () => {
    expect(
      isAllowedOrigin("https://silver-bank.example", ["https://silver-bank.example"]),
    ).toBe(true);
  });

  test("allows generated Vercel preview URLs for the SilverBank frontend", () => {
    expect(
      isAllowedOrigin(
        "https://frontend-8x8wnz15u-eduardo-akere.vercel.app",
        [],
      ),
    ).toBe(true);
  });

  test("rejects unrelated Vercel projects and insecure preview origins", () => {
    expect(
      isAllowedOrigin("https://other-project-123-eduardo-akere.vercel.app", []),
    ).toBe(false);
    expect(
      isAllowedOrigin("http://frontend-8x8wnz15u-eduardo-akere.vercel.app", []),
    ).toBe(false);
  });
});
