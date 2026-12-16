import { describe, expect, it } from "@jest/globals";
import { redactMigrationLog } from "./start.js";

describe("redactMigrationLog", () => {
  it("redacts connection strings and duplicate-key values", () => {
    const input = [
      "postgresql://user:secret@host/db?sslmode=require",
      "ERROR: duplicate key value violates unique constraint",
      "DETAIL: Key (userId)=(sensitive-user-id) already exists.",
      "Key (userId)=(sensitive-user-id) already exists.",
    ].join("\n");

    const output = redactMigrationLog(input);

    expect(output).not.toContain("secret");
    expect(output).not.toContain("sensitive-user-id");
    expect(output).toContain("[DATABASE_URL_REDACTED]");
    expect(output).toContain("Key (userId)=(<redacted>) already exists.");
    expect(output).not.toContain("DETAIL:");
  });

  it("limits diagnostic output", () => {
    expect(redactMigrationLog("x".repeat(9000))).toHaveLength(8000);
  });
});
