import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export function useTempDataDir(): void {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "inbox-test-"));
  process.env.INBOX_DATA_DIR = path.join(tmpDir, "data");
  process.env.INBOX_LOG_DIR = path.join(tmpDir, "logs");
  process.env.INBOX_CONFIG_DIR = path.join(tmpDir, "config");
}
