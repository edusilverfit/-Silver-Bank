import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Client } from "pg";

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

export function redactMigrationLog(value) {
  return String(value ?? "")
    .replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[DATABASE_URL_REDACTED]")
    .replace(/Key \(([^)]+)\)=\([^)]+\) already exists\./gi, "Key ($1)=(<redacted>) already exists.")
    .split("\n")
    .filter((line) => !/^\s*DETAIL:/i.test(line))
    .join("\n")
    .slice(0, 8000);
}

export async function reportFailedMigrations(connectionString) {
  if (!connectionString) {
    console.error("[migration-diagnostic] DATABASE_URL/DIRECT_URL ausente; não foi possível consultar o histórico.");
    return;
  }

  const client = new Client({ connectionString });

  try {
    await client.connect();
    const result = await client.query(`
      SELECT migration_name, started_at, logs
      FROM "_prisma_migrations"
      WHERE finished_at IS NULL
        AND rolled_back_at IS NULL
      ORDER BY started_at DESC
      LIMIT 5
    `);

    if (result.rows.length === 0) {
      console.error("[migration-diagnostic] Nenhuma migration pendente/falha encontrada em _prisma_migrations.");
      return;
    }

    for (const row of result.rows) {
      console.error("[migration-diagnostic] Migration com falha:", row.migration_name);
      console.error("[migration-diagnostic] Iniciada em:", row.started_at?.toISOString?.() ?? row.started_at);
      console.error("[migration-diagnostic] Erro registrado pelo Prisma:");
      console.error(redactMigrationLog(row.logs || "O Prisma não registrou detalhes em logs."));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error("[migration-diagnostic] Não foi possível ler _prisma_migrations:", redactMigrationLog(message));
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function main() {
  const migration = spawnSync(npmCommand, ["run", "migrate:deploy"], {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });

  if (migration.error || migration.status !== 0) {
    if (migration.error) {
      console.error("[startup] Falha ao executar o comando de migrations:", migration.error.message);
    }

    await reportFailedMigrations(process.env.DIRECT_URL || process.env.DATABASE_URL);
    process.exitCode = migration.status || 1;
    return;
  }

  const server = spawnSync(process.execPath, ["dist/src/server.js"], {
    stdio: "inherit",
    env: process.env,
  });

  if (server.error) {
    console.error("[startup] Falha ao iniciar o servidor:", server.error.message);
  }

  process.exitCode = server.status ?? 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
