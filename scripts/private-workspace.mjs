import { cp, lstat, readFile, writeFile } from "node:fs/promises";
import { basename, relative, resolve, sep } from "node:path";
import { execFileSync } from "node:child_process";

export const PRIVATE_WORKSPACE_MARKER = ".codex-private-workspace.json";

export class PrivateWorkspaceError extends Error {
  constructor(message) {
    super(message);
    this.name = "PrivateWorkspaceError";
  }
}

async function pathExists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function isInside(parent, candidate) {
  const path = relative(parent, candidate);
  return path === "" || (!path.startsWith(`..${sep}`) && path !== "..");
}

function shouldCopy(sourceRoot, path) {
  const pathRelative = relative(sourceRoot, path).replaceAll("\\", "/");
  if (!pathRelative) return true;
  const segments = pathRelative.split("/");
  const name = basename(path).toLowerCase();
  if (segments[0] === ".git") return false;
  if (["output", "node_modules", "coverage", "verification-output"].includes(segments[0])) return false;
  if (segments[0] === "knowledge" && segments[1] === "private") return false;
  if (pathRelative === PRIVATE_WORKSPACE_MARKER) return false;
  if (name === ".ds_store" || name === "thumbs.db") return false;
  if (name === ".env" || (name.startsWith(".env.") && name !== ".env.example")) return false;
  if (name.endsWith(".log") || name.endsWith(".tmp")) return false;
  return true;
}

function runGit(argumentsList, cwd) {
  try {
    return execFileSync("git", argumentsList, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message;
    throw new PrivateWorkspaceError(`Git command failed: git ${argumentsList.join(" ")}: ${detail}`);
  }
}

function readSourceProvenance(sourceRoot) {
  let revision = "";
  let url = "";
  try {
    revision = runGit(["rev-parse", "HEAD"], sourceRoot);
  } catch {
    // A downloaded archive may not contain source Git metadata.
  }
  try {
    url = runGit(["remote", "get-url", "origin"], sourceRoot);
  } catch {
    // Provenance is optional; the private destination still receives no remote.
  }
  return { revision, url };
}

export async function createPrivateWorkspace({ sourceRoot, destination }) {
  const source = resolve(sourceRoot);
  const target = resolve(destination);
  if (!(await pathExists(source))) throw new PrivateWorkspaceError(`Source does not exist: ${source}`);
  if (await pathExists(target)) throw new PrivateWorkspaceError(`Destination already exists; nothing was changed: ${target}`);
  if (isInside(source, target)) {
    throw new PrivateWorkspaceError("Destination must be outside the public starter source folder.");
  }

  await cp(source, target, {
    recursive: true,
    errorOnExist: true,
    filter: (path) => shouldCopy(source, path),
  });
  runGit(["init", "-b", "main"], target);

  let packageName = basename(source);
  try {
    packageName = JSON.parse(await readFile(resolve(source, "package.json"), "utf8")).name || packageName;
  } catch {
    // Folder name is sufficient provenance when package.json is absent.
  }
  const provenance = readSourceProvenance(source);
  const marker = {
    schemaVersion: 1,
    mode: "private-local",
    sourceStarter: packageName,
    sourceRevision: provenance.revision,
    sourceUrl: provenance.url,
    gitRemotePolicy: "none-configured",
    operationalDataRequiresHumanReview: true,
  };
  await writeFile(resolve(target, PRIVATE_WORKSPACE_MARKER), `${JSON.stringify(marker, null, 2)}\n`, "utf8");
  const verification = await verifyPrivateWorkspace(target);
  return { destination: target, ...verification };
}

export async function verifyPrivateWorkspace(rootDirectory) {
  const root = resolve(rootDirectory);
  if (!(await pathExists(resolve(root, ".git")))) {
    throw new PrivateWorkspaceError("Private workspace is missing its local .git repository.");
  }
  let marker;
  try {
    marker = JSON.parse(await readFile(resolve(root, PRIVATE_WORKSPACE_MARKER), "utf8"));
  } catch {
    throw new PrivateWorkspaceError(`Private workspace marker is missing or invalid: ${PRIVATE_WORKSPACE_MARKER}`);
  }
  if (marker.mode !== "private-local" || marker.gitRemotePolicy !== "none-configured") {
    throw new PrivateWorkspaceError("Private workspace marker does not declare the no-remote private-local boundary.");
  }
  const gitRoot = resolve(runGit(["rev-parse", "--show-toplevel"], root));
  if (gitRoot.toLowerCase() !== root.toLowerCase()) {
    throw new PrivateWorkspaceError(`Git root mismatch: expected ${root}, found ${gitRoot}`);
  }
  const remotes = runGit(["remote"], root).split(/\r?\n/).filter(Boolean);
  if (remotes.length) {
    throw new PrivateWorkspaceError(`Private workspace has configured Git remote(s): ${remotes.join(", ")}`);
  }
  return { ok: true, remotes, marker };
}
