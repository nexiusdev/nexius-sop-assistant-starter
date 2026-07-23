# SOP Assistant Repository Rules

## Evidence boundary

- Treat only files in `knowledge/approved/` as authoritative company guidance.
- Never use `knowledge/under-review/` or `knowledge/archived/` as approved policy.
- Inspect the cited section directly before answering.
- Cite document title, version, section, owner, and review date.
- If approved evidence is absent, incomplete, conflicting, stale, or restricted, say so and escalate.

## Human control

- Humans retain accountability for approvals, payments, access, employment, legal, safety, security, privacy, and policy decisions.
- Do not perform irreversible or external actions from an SOP answer.
- Do not invent rules, owners, deadlines, permissions, or company facts.
- Ask before modifying source documents, registers, or logs.

## Repository work

- Run `npm test` after changing sources, registers, templates, the skill, or validation scripts.
- Keep public examples fictional.
- Never commit secrets, personal data, customer data, or proprietary company documents to a public repository.
- Treat the downloaded public source as distribution-only.
- Before using operational information, run `npm run setup:private`, open the generated folder, and require `npm run verify:private` to pass.
- Refuse operational information when the privacy check fails or any Git remote exists unexpectedly.
- Never commit or push operational information back to the public source repository.
- Add a later Git remote only with explicit human approval after verifying that it is private and controlled by the user.
- Preserve source history and record replacements when archiving guidance.
