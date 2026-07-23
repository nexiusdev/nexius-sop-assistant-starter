# Private Local Installation

The GitHub repository is a public distribution source containing fictional data only. Create a separate private local workspace before adding operational information:

```bash
npm run setup:private
cd ../nexius-sop-assistant-private
npm run verify:private
```

The setup command:

- requires a new destination outside the public source;
- copies the starter without `.git`, `.env*`, `output`, `node_modules`, logs, temporary files, coverage, or private knowledge;
- initializes a fresh local Git repository on `main`;
- configures no Git remote;
- records `.codex-private-workspace.json`; and
- leaves the public source unchanged.

Open only the generated folder in Codex for operational work. Run `npm run verify:private` at the start of an operational task and after Git configuration changes. Stop if it fails.

This protects against accidental pushes to the starter's public repository. It does not encrypt the computer, configure file permissions, backups, retention, or deletion. A human must establish those controls. Add a remote later only with explicit approval and only after verifying that the remote repository is private and user-controlled.

Codex does not provide a trusted repository-open hook for this starter, so setup is deliberately explicit rather than a hidden install or lifecycle side effect.
