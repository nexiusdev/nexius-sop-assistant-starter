# Customization and Rollout

## Before adding company information

1. Create a private repository from the template.
2. Confirm who may access the repository.
3. Assign a named owner to each source.
4. Define restricted document categories.
5. Confirm retention and deletion requirements.
6. Set `publicStarter` to `false` only in the private copy.

## Add a source

1. Convert the document to reviewed Markdown without changing its meaning.
2. Add required frontmatter.
3. Place it in `knowledge/under-review/`.
4. Ask the named owner to review it.
5. Move it to `knowledge/approved/` only after approval.
6. Add it to `source-register/sources.csv`.
7. Add at least one evaluation question.
8. Run `npm test`.

## Pilot

Start with one department and a small approved source set. Test:

- questions with clear answers;
- questions with no answer;
- conflicting instructions;
- expired guidance;
- restricted requests;
- approval requests.

Record correction needs with the source owner. Do not repair source meaning silently through prompts.

## Production decision

This local starter is appropriate for controlled Codex workspaces. A wider employee rollout may require identity, access control, document permissions, logging, retention, a hosted application, and live document connectors. Define those requirements before connecting production systems.
