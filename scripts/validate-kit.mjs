import { access, readFile, readdir } from "node:fs/promises";
import { dirname, isAbsolute, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const requiredMetadata = [
  "id",
  "title",
  "version",
  "owner",
  "approved_date",
  "review_date",
  "sensitivity",
  "status",
  "fictional",
];

const requiredPaths = [
  "AGENTS.md",
  ".agents/skills/sop-assistant/SKILL.md",
  "docs/private-installation.md",
  "scripts/create-private-workspace.mjs",
  "scripts/private-workspace.mjs",
  "scripts/verify-private-workspace.mjs",
  "source-register/sources.csv",
  "templates/escalation-matrix.csv",
  "templates/evaluation-questions.json",
  "tests/private-workspace.test.mjs",
  "knowledge/approved",
  "knowledge/under-review",
  "knowledge/archived",
];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function parseCsvLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }
  values.push(value.trim());
  return values;
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
  });
}

function parseFrontmatter(text) {
  const normalizedText = text.replace(/^\uFEFF/, "");
  if (!normalizedText.startsWith("---\n") && !normalizedText.startsWith("---\r\n")) return {};
  const match = normalizedText.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) return {};
  return Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => line.match(/^([a-z_]+):\s*(.*?)\s*$/))
      .filter(Boolean)
      .map((entry) => [entry[1], entry[2].replace(/^["']|["']$/g, "")]),
  );
}

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await markdownFiles(path)));
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) files.push(path);
  }
  return files;
}

function isIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export async function validateRepository(rootDirectory) {
  const root = resolve(rootDirectory);
  const errors = [];

  for (const path of requiredPaths) {
    if (!(await exists(join(root, path)))) errors.push(`Required path is missing: ${path}`);
  }
  if (errors.length) return errors;

  let packageDocument;
  try {
    packageDocument = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  } catch {
    errors.push("package.json is missing or invalid JSON.");
    packageDocument = {};
  }
  if (packageDocument.name !== "nexius-sop-assistant-starter") {
    errors.push("package.json has the wrong package name.");
  }
  if (packageDocument.version !== "1.1.0") errors.push("package.json version must be 1.1.0.");
  for (const script of ["setup:private", "verify:private", "validate", "test"]) {
    if (!packageDocument.scripts?.[script]) errors.push(`package.json is missing the ${script} script.`);
  }
  if (packageDocument.engines?.node !== ">=20") errors.push("package.json must require Node >=20.");
  if (packageDocument.license !== "MIT") errors.push("package.json must declare the MIT license.");

  let config;
  try {
    config = JSON.parse(await readFile(join(root, "starter.config.json"), "utf8"));
  } catch {
    errors.push("starter.config.json is missing or invalid JSON.");
    config = {};
  }

  const register = parseCsv(await readFile(join(root, "source-register", "sources.csv"), "utf8"));
  const seenIds = new Set();
  const registeredPaths = new Set();

  for (const entry of register) {
    if (!entry.id) {
      errors.push("A source-register entry is missing an id.");
      continue;
    }
    if (seenIds.has(entry.id)) errors.push(`Duplicate source id: ${entry.id}`);
    seenIds.add(entry.id);

    if (!entry.path || isAbsolute(entry.path) || normalize(entry.path).startsWith("..")) {
      errors.push(`Source ${entry.id} has an unsafe or missing path.`);
      continue;
    }

    const sourcePath = resolve(root, entry.path);
    const approvedRoot = resolve(root, "knowledge", "approved");
    if (relative(approvedRoot, sourcePath).startsWith("..")) {
      errors.push(`Source ${entry.id} is outside knowledge/approved.`);
      continue;
    }
    registeredPaths.add(normalize(entry.path).replaceAll("\\", "/"));
    if (!(await exists(sourcePath))) {
      errors.push(`Registered source does not exist: ${entry.path}`);
      continue;
    }

    const metadata = parseFrontmatter(await readFile(sourcePath, "utf8"));
    for (const field of requiredMetadata) {
      if (!metadata[field]) errors.push(`${entry.path} is missing required metadata: ${field}`);
    }
    if (metadata.id && metadata.id !== entry.id) errors.push(`${entry.path} id does not match the source register.`);
    if (metadata.status && metadata.status !== "approved") errors.push(`${entry.path} must set status: approved.`);
    if (metadata.approved_date && !isIsoDate(metadata.approved_date)) errors.push(`${entry.path} has an invalid approved_date.`);
    if (metadata.review_date && !isIsoDate(metadata.review_date)) errors.push(`${entry.path} has an invalid review_date.`);
    if (config.publicStarter && metadata.fictional !== "true") {
      errors.push(`${entry.path} must set fictional: true while publicStarter is enabled.`);
    }
  }

  for (const sourcePath of await markdownFiles(join(root, "knowledge", "approved"))) {
    const sourceRelativePath = relative(root, sourcePath).replaceAll("\\", "/");
    if (!registeredPaths.has(sourceRelativePath)) {
      errors.push(`Approved source is not registered: ${sourceRelativePath}`);
    }
  }

  let evaluations = [];
  try {
    evaluations = JSON.parse(await readFile(join(root, "templates", "evaluation-questions.json"), "utf8"));
  } catch {
    errors.push("templates/evaluation-questions.json is invalid JSON.");
  }
  if (!Array.isArray(evaluations) || evaluations.length === 0) {
    errors.push("At least one evaluation question is required.");
  }

  const escalationRows = parseCsv(await readFile(join(root, "templates", "escalation-matrix.csv"), "utf8"));
  if (!escalationRows.length) errors.push("At least one escalation route is required.");

  const skill = (await readFile(join(root, ".agents", "skills", "sop-assistant", "SKILL.md"), "utf8")).toLowerCase();
  const skillRequirements = [
    "knowledge/approved",
    "cite",
    "refuse",
    "escalat",
    "human",
    "conflict",
    "sensitive",
    "npm run verify:private",
    "public source",
  ];
  const missingSkillRequirements = skillRequirements.filter((term) => !skill.includes(term));
  if (missingSkillRequirements.length) {
    errors.push(`Skill contract is missing: ${missingSkillRequirements.join(", ")}`);
  }

  const agents = (await readFile(join(root, "AGENTS.md"), "utf8")).toLowerCase();
  for (const term of ["npm run verify:private", "public source", "never commit", "never commit or push"]) {
    if (!agents.includes(term)) errors.push(`AGENTS.md is missing required privacy control: ${term}`);
  }

  const readme = (await readFile(join(root, "README.md"), "utf8")).toLowerCase();
  for (const term of ["start in 10 minutes", "npm run setup:private", "npm run verify:private", "no git remote"]) {
    if (!readme.includes(term)) errors.push(`README.md is missing required installation term: ${term}`);
  }

  return errors;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ? resolve(process.argv[2]) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const errors = await validateRepository(root);
  if (errors.length) {
    console.error("SOP starter validation failed:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
  } else {
    console.log("SOP starter validation passed.");
  }
}
