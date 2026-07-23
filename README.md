# Nexius SOP Assistant Starter

A free, local-first starter for answering company process questions in Codex Desktop using approved SOPs, exact citations, and human escalation.

[![Validate starter](https://github.com/nexiuslabspublic/nexius-sop-assistant-starter/actions/workflows/validate.yml/badge.svg)](https://github.com/nexiuslabspublic/nexius-sop-assistant-starter/actions/workflows/validate.yml)

## What you get

- A repo-scoped `$sop-assistant` skill for Codex Desktop.
- A strict approved-source boundary.
- Source ownership and review-date controls.
- A fictional sample SOP.
- Grounded, unsupported, conflicting, stale, and restricted answer behaviours.
- A human escalation matrix.
- Zero-dependency validation and tests.

This is a starter kit, not a hosted service. It requires no model API key or database.

## Start in 10 minutes

### 1. Download the public starter

Clone the distribution source:

```bash
git clone https://github.com/nexiuslabspublic/nexius-sop-assistant-starter.git
cd nexius-sop-assistant-starter
```

Keep this public source clone fictional. Do not add operational information to it.

### 2. Create your private local workspace

Install Node.js 20 or newer. No package installation is required. Run:

```bash
npm run setup:private
cd ../nexius-sop-assistant-private
npm run verify:private
```

This creates a separate folder with a fresh local Git repository on `main`, no Git remote, and a privacy marker. The public source clone is unchanged. For a custom location, use:

```bash
npm run setup:private -- --destination C:\work\my-private-sop-assistant
```

Close the public source clone and open the new private folder in Codex.

### 3. Check the private starter

```bash
npm test
```

### 4. Replace the fictional sample

1. Add reviewed Markdown SOPs to `knowledge/approved/`.
2. Include the required frontmatter shown in the sample.
3. Update `source-register/sources.csv`.
4. Set `publicStarter` to `false` in `starter.config.json` only after your copy is private and you are intentionally adding real information.
5. Run `npm test` again.

### 5. Use the repo-scoped skill

Open this repository as your Codex workspace. The repo-scoped skill appears automatically.

Ask:

```text
$sop-assistant What information do I need before requesting a new supplier?
```

Or use ordinary language:

```text
According to our approved SOPs, who can approve a new supplier?
```

## Expected answer

The assistant responds with:

1. `Answer`
2. `Sources`
3. `Evidence status`
4. `Human control`
5. `Next step`

It refuses to invent guidance when approved evidence is missing and escalates high-impact decisions to a human owner.

## Source states

| Directory | Meaning | Can answer policy questions? |
|---|---|---|
| `knowledge/approved/` | Reviewed and approved guidance | Yes |
| `knowledge/under-review/` | Draft or pending approval | No |
| `knowledge/archived/` | Withdrawn or superseded guidance | No |

## Safety boundary

The starter does not approve suppliers, payments, access, employment actions, legal interpretations, safety decisions, security actions, privacy requests, or policy changes. Humans remain accountable.

Never add secrets, personal data, customer data, or confidential company files to a public repository. See [SECURITY.md](SECURITY.md).

## Customize the workflow

- Edit `templates/escalation-matrix.csv` to match your accountable roles.
- Expand `templates/evaluation-questions.json` with real employee questions.
- Update `.agents/skills/sop-assistant/SKILL.md` only when the evidence and human-control contract remains intact.
- Keep `AGENTS.md` as the durable repository rule set.

See [docs/private-installation.md](docs/private-installation.md) for the privacy contract and [docs/customization.md](docs/customization.md) for the controlled rollout checklist.

## Validate changes

```bash
npm run validate
npm run verify:private
npm test
```

GitHub Actions runs the same tests on every push and pull request.

## What this starter does not include

- A hosted employee portal.
- User authentication or document-level permissions.
- Live SharePoint, Drive, Notion, or intranet synchronization.
- Conversation logging.
- An automatic Codex repository-open hook; private workspace creation is an explicit one-command step.
- A configured Git remote. A human may later add only a repository they control and have verified is private.
- Legal, HR, security, privacy, safety, or compliance certification.

Add these only after defining access, retention, audit, and human-approval requirements.

## License

MIT. You may use, modify, and redistribute the starter. Nexius Labs provides it without warranty.
