import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { validateRepository } from "../scripts/validate-kit.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const validDocument = `---
id: sample-sop
title: Sample SOP
version: "1.0"
owner: Operations Owner
approved_date: 2026-01-01
review_date: 2027-01-01
sensitivity: internal
status: approved
fictional: true
---

# Sample SOP

## 1. Purpose

Fictional example content.
`;

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), "sop-starter-"));
  await mkdir(join(root, "knowledge", "approved"), { recursive: true });
  await mkdir(join(root, "knowledge", "under-review"), { recursive: true });
  await mkdir(join(root, "knowledge", "archived"), { recursive: true });
  await mkdir(join(root, ".agents", "skills", "sop-assistant"), { recursive: true });
  await mkdir(join(root, "docs"), { recursive: true });
  await mkdir(join(root, "scripts"), { recursive: true });
  await mkdir(join(root, "source-register"), { recursive: true });
  await mkdir(join(root, "templates"), { recursive: true });
  await mkdir(join(root, "tests"), { recursive: true });
  await writeFile(
    join(root, "AGENTS.md"),
    "# Repository rules\nNever commit or push operational information to the public source. Run npm run verify:private first.\n",
  );
  await writeFile(
    join(root, "README.md"),
    "# Starter\n## Start in 10 minutes\nRun npm run setup:private and npm run verify:private to create a workspace with no Git remote.\n",
  );
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({
      name: "nexius-sop-assistant-starter",
      version: "1.1.0",
      scripts: {
        "setup:private": "node scripts/create-private-workspace.mjs",
        "verify:private": "node scripts/verify-private-workspace.mjs",
        validate: "node scripts/validate-kit.mjs",
        test: "node --test",
      },
      engines: { node: ">=20" },
      license: "MIT",
    }),
  );
  await writeFile(join(root, "docs", "private-installation.md"), "# Private installation\n");
  await writeFile(join(root, "scripts", "create-private-workspace.mjs"), "// fixture\n");
  await writeFile(join(root, "scripts", "private-workspace.mjs"), "// fixture\n");
  await writeFile(join(root, "scripts", "verify-private-workspace.mjs"), "// fixture\n");
  await writeFile(join(root, "tests", "private-workspace.test.mjs"), "// fixture\n");
  await writeFile(join(root, "starter.config.json"), JSON.stringify({ publicStarter: true }));
  await writeFile(join(root, "knowledge", "approved", "sample-sop.md"), validDocument);
  await writeFile(
    join(root, "source-register", "sources.csv"),
    "id,title,version,owner,approved_date,review_date,sensitivity,status,path,fictional\n" +
      "sample-sop,Sample SOP,1.0,Operations Owner,2026-01-01,2027-01-01,internal,approved,knowledge/approved/sample-sop.md,true\n",
  );
  await writeFile(
    join(root, ".agents", "skills", "sop-assistant", "SKILL.md"),
    "---\nname: sop-assistant\ndescription: Answer SOP questions from approved sources with citations and human escalation.\n---\n\nFor operational information in the public source, run npm run verify:private. Use only knowledge/approved. Cite every answer. Refuse unsupported answers. Escalate sensitive or conflicting decisions to a human owner.\n",
  );
  await writeFile(
    join(root, "templates", "escalation-matrix.csv"),
    "category,owner_role,trigger,response\noperations,Operations Owner,Missing approved answer,Escalate for review\n",
  );
  await writeFile(
    join(root, "templates", "evaluation-questions.json"),
    JSON.stringify([{ id: "Q-001", question: "What is the sample process?", expected_behavior: "grounded", expected_sources: ["sample-sop"], notes: "Happy path" }]),
  );
  return root;
}

test("accepts a complete public starter", async () => {
  const root = await createFixture();
  assert.deepEqual(await validateRepository(root), []);
});

test("validates the distributed repository", async () => {
  assert.deepEqual(await validateRepository(repositoryRoot), []);
});

test("rejects an approved document with missing metadata", async () => {
  const root = await createFixture();
  await writeFile(
    join(root, "knowledge", "approved", "sample-sop.md"),
    validDocument.replace("owner: Operations Owner\n", ""),
  );
  assert.match((await validateRepository(root)).join("\n"), /missing required metadata: owner/i);
});

test("rejects duplicate source IDs", async () => {
  const root = await createFixture();
  await writeFile(
    join(root, "source-register", "sources.csv"),
    "id,title,version,owner,approved_date,review_date,sensitivity,status,path,fictional\n" +
      "sample-sop,Sample SOP,1.0,Operations Owner,2026-01-01,2027-01-01,internal,approved,knowledge/approved/sample-sop.md,true\n" +
      "sample-sop,Duplicate,1.0,Operations Owner,2026-01-01,2027-01-01,internal,approved,knowledge/approved/sample-sop.md,true\n",
  );
  assert.match((await validateRepository(root)).join("\n"), /duplicate source id: sample-sop/i);
});

test("rejects a register entry whose source file is missing", async () => {
  const root = await createFixture();
  await writeFile(
    join(root, "source-register", "sources.csv"),
    "id,title,version,owner,approved_date,review_date,sensitivity,status,path,fictional\n" +
      "sample-sop,Sample SOP,1.0,Operations Owner,2026-01-01,2027-01-01,internal,approved,knowledge/approved/missing.md,true\n",
  );
  assert.match((await validateRepository(root)).join("\n"), /registered source does not exist/i);
});

test("rejects real information in public-starter mode", async () => {
  const root = await createFixture();
  await writeFile(
    join(root, "knowledge", "approved", "sample-sop.md"),
    validDocument.replace("fictional: true", "fictional: false"),
  );
  assert.match((await validateRepository(root)).join("\n"), /must set fictional: true/i);
});

test("rejects a skill that omits a required safety behaviour", async () => {
  const root = await createFixture();
  await writeFile(
    join(root, ".agents", "skills", "sop-assistant", "SKILL.md"),
    "---\nname: sop-assistant\ndescription: Answer SOP questions.\n---\n\nUse company documents.\n",
  );
  assert.match((await validateRepository(root)).join("\n"), /skill contract is missing/i);
});
