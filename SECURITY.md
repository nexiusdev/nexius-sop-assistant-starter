# Security and Privacy

## Public template warning

This repository contains fictional data only. Do not commit real SOPs, personal data, customer data, credentials, access tokens, bank details, security configurations, or confidential information to a public fork.

## Safe adoption

- Run `npm run setup:private`, open the generated local workspace, and require `npm run verify:private` to pass before adding company information.
- Keep the generated Git repository remote-free unless a human explicitly approves and verifies a private, user-controlled remote.
- Never add company information to, commit it in, or push it from the public distribution source.
- Apply repository access controls appropriate to the documents.
- Preserve the approved, under-review, and archived boundaries.
- Do not place secrets in prompts, source files, logs, issues, or pull requests.
- Review Codex permissions before allowing file or external-system changes.
- Add identity and document-level authorization before broad employee deployment.

## Reporting a vulnerability

Do not open a public issue containing sensitive details. Use GitHub's private vulnerability reporting for this repository. Do not include real company documents or credentials.

## Supported version

Security fixes are applied to the latest release on the default branch.
