import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createPrivateWorkspace } from "./private-workspace.mjs";

const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function destinationFrom(argumentsList) {
  const index = argumentsList.indexOf("--destination");
  if (index >= 0 && argumentsList[index + 1]) return resolve(argumentsList[index + 1]);
  if (argumentsList.includes("--help")) return "";
  return resolve(sourceRoot, "..", "nexius-sop-assistant-private");
}

const destination = destinationFrom(process.argv.slice(2));
if (!destination) {
  console.log("Usage: npm run setup:private -- --destination <new-folder>");
} else {
  createPrivateWorkspace({ sourceRoot, destination })
    .then((result) => {
      console.log("Private local workspace created.");
      console.log(`Open this folder in Codex: ${result.destination}`);
      console.log("Git remotes: none");
      console.log("The public source clone was not modified.");
    })
    .catch((error) => {
      console.error(`Private workspace setup refused: ${error.message}`);
      process.exitCode = 1;
    });
}
