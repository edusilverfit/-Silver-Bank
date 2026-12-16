import test from "node:test";
import assert from "node:assert/strict";
import { redactMigrationLog } from "./start.js";

test("redacts connection strings and duplicate-key values", () => {
  const input = [
    "postgresql://user:secret@host/db?sslmode=require",
    "ERROR: duplicate key value violates unique constraint",
    "DETAIL: Key (userId)=(sensitive-user-id) already exists.",
    "Key (userId)=(sensitive-user-id) already exists.",
  ].join("\n");

  const output = redactMigrationLog(input);

  assert.equal(output.includes("secret"), false);
  assert.equal(output.includes("sensitive-user-id"), false);
  assert.match(output, /\[DATABASE_URL_REDACTED\]/);
  assert.match(output, /Key \(userId\)=\(<redacted>\) already exists\./);
  assert.equal(output.includes("DETAIL:"), false);
});

test("limits diagnostic output", () => {
  assert.equal(redactMigrationLog("x".repeat(9000)).length, 8000);
});
