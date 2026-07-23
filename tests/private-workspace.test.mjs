import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";

import {
  PrivateWorkspaceError,
  createPrivateWorkspace,
  verifyPrivateWorkspace,
} from "../scripts/private-workspace.mjs";

async function sourceFixture() {
  const parent = await mkdtemp(join(tmpdir(), "starter-private-source-"));
  const source = resolve(parent, "public-source");
  await mkdir(resolve(source, "output"), { recursive: true });
  await mkdir(resolve(source, "node_modules", "example"), { recursive: true });
  await writeFile(resolve(source, "README.md"), "# Fictional starter\n", "utf8");
  await writeFile(resolve(source, "starter.config.json"), '{"publicStarter":true}\n', "utf8");
  await writeFile(resolve(source, ".env"), "SHOULD_NOT_COPY=true\n", "utf8");
  await writeFile(resolve(source, "output", "generated.txt"), "generated\n", "utf8");
  await writeFile(resolve(source, "node_modules", "example", "index.js"), "ignored\n", "utf8");
  execFileSync("git", ["init", "-b", "main"], { cwd: source });
  execFileSync("git", ["remote", "add", "origin", "https://github.com/example/public-starter.git"], { cwd: source });
  return { parent, source };
}

test("creates a separate local Git workspace with no remote and leaves source origin unchanged", async () => {
  const { parent, source } = await sourceFixture();
  const destination = resolve(parent, "private-workspace");
  const result = await createPrivateWorkspace({ sourceRoot: source, destination });

  assert.equal(result.destination, destination);
  await access(resolve(destination, ".git"));
  await access(resolve(destination, "README.md"));
  await access(resolve(destination, ".codex-private-workspace.json"));
  await assert.rejects(access(resolve(destination, ".env")));
  await assert.rejects(access(resolve(destination, "output")));
  await assert.rejects(access(resolve(destination, "node_modules")));

  const destinationRemotes = execFileSync("git", ["remote"], { cwd: destination, encoding: "utf8" }).trim();
  const sourceOrigin = execFileSync("git", ["remote", "get-url", "origin"], { cwd: source, encoding: "utf8" }).trim();
  assert.equal(destinationRemotes, "");
  assert.equal(sourceOrigin, "https://github.com/example/public-starter.git");
  assert.equal((await verifyPrivateWorkspace(destination)).ok, true);
});

test("refuses an existing destination without overwriting it", async () => {
  const { parent, source } = await sourceFixture();
  const destination = resolve(parent, "existing");
  await mkdir(destination);
  await writeFile(resolve(destination, "keep.txt"), "preserve me\n", "utf8");

  await assert.rejects(
    createPrivateWorkspace({ sourceRoot: source, destination }),
    (error) => error instanceof PrivateWorkspaceError && /already exists/i.test(error.message),
  );
  assert.equal(await readFile(resolve(destination, "keep.txt"), "utf8"), "preserve me\n");
});

test("refuses to treat the public source clone as a private workspace", async () => {
  const { source } = await sourceFixture();
  await assert.rejects(
    verifyPrivateWorkspace(source),
    (error) => error instanceof PrivateWorkspaceError && /marker|remote/i.test(error.message),
  );
});
