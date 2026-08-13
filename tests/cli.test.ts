import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function runCli(args: string[], envOverrides: Record<string, string> = {}): string {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-cli-test-"));
  const env = {
    ...process.env,
    INBOX_DATA_DIR: path.join(tmpDir, "data"),
    INBOX_LOG_DIR: path.join(tmpDir, "logs"),
    INBOX_CONFIG_DIR: path.join(tmpDir, "config"),
    ANTHROPIC_API_KEY: "",
    ...envOverrides,
  };
  return execFileSync(process.execPath, ["--import", "tsx", path.join(ROOT, "src/cli.ts"), ...args], {
    cwd: ROOT,
    env,
    encoding: "utf8",
  });
}

function runCliInDir(dataDir: string, args: string[]): string {
  const env = {
    ...process.env,
    INBOX_DATA_DIR: path.join(dataDir, "data"),
    INBOX_LOG_DIR: path.join(dataDir, "logs"),
    INBOX_CONFIG_DIR: path.join(dataDir, "config"),
    ANTHROPIC_API_KEY: "",
  };
  return execFileSync(process.execPath, ["--import", "tsx", path.join(ROOT, "src/cli.ts"), ...args], {
    cwd: ROOT,
    env,
    encoding: "utf8",
  });
}

test("inbox add captura um item e mostra o id", () => {
  const out = runCli(["add", "estudar", "MCP"]);
  assert.match(out, /Capturado/);
  assert.match(out, /ID: #1/);
});

test("inbox status roda sem erro em base vazia", () => {
  const out = runCli(["status"]);
  assert.match(out, /PERSONAL INBOX AI/);
});

test("fluxo completo: add -> inbox -> next -> done -> arquivar mantidos entre chamadas", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-cli-flow-"));
  runCliInDir(tmp, ["add", "verificar certificacao AWS"]);
  const inboxOut = runCliInDir(tmp, ["inbox"]);
  assert.match(inboxOut, /#1/);

  const nextOut = runCliInDir(tmp, ["next", "1", "abrir", "site", "da", "AWS"]);
  assert.match(nextOut, /Proxima acao definida/);

  const doneOut = runCliInDir(tmp, ["done", "1"]);
  assert.match(doneOut, /concluido/);

  const showOut = runCliInDir(tmp, ["show", "1"]);
  assert.match(showOut, /Status: concluido/);
});

function expectFailure(args: string[]): string {
  try {
    runCli(args);
    throw new Error("esperava que o comando falhasse, mas ele teve sucesso");
  } catch (err) {
    const e = err as { stderr?: Buffer; stdout?: Buffer };
    return String(e.stderr ?? "") + String(e.stdout ?? "");
  }
}

test("comando desconhecido retorna erro e nao quebra silenciosamente", () => {
  const output = expectFailure(["comando-que-nao-existe"]);
  assert.match(output, /Comando desconhecido/);
});

test("inbox add sem conteudo retorna erro claro", () => {
  const output = expectFailure(["add"]);
  assert.match(output, /Conteudo vazio/);
});
