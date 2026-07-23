import { resolve } from "node:path";

import { verifyPrivateWorkspace } from "./private-workspace.mjs";

verifyPrivateWorkspace(resolve(process.cwd()))
  .then(() => {
    console.log("Private workspace verified: local Git repository with no remotes.");
  })
  .catch((error) => {
    console.error(`Private workspace verification failed: ${error.message}`);
    process.exitCode = 1;
  });
