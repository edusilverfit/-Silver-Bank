import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { sendPasswordResetEmail } from "./emailService.js";

describe("sendPasswordResetEmail", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("registra os dados do e-mail e confirma o processamento", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(
      sendPasswordResetEmail(
        "cliente@example.com",
        "Cliente Silver",
        "https://silver-bank.example/reset-password?token=abc",
      ),
    ).resolves.toBe(true);

    expect(logSpy).toHaveBeenNthCalledWith(1, "Email:", "cliente@example.com");
    expect(logSpy).toHaveBeenNthCalledWith(2, "Name:", "Cliente Silver");
    expect(logSpy).toHaveBeenNthCalledWith(
      3,
      "Reset Link:",
      "https://silver-bank.example/reset-password?token=abc",
    );
  });
});
