# Source Maintenance

## Add or revise a source

1. Place draft content in `knowledge/under-review/`.
2. Add complete frontmatter using the repository schema.
3. Set `status: under-review`.
4. Ask the named owner to review meaning, permissions, and effective dates.
5. Move the file to `knowledge/approved/` only after explicit owner approval.
6. Set `status: approved`, record the approval and review dates, and update `source-register/sources.csv`.
7. Run `npm test`.

## Archive a source

1. Confirm the exact replacement or reason for withdrawal.
2. Move the file to `knowledge/archived/`.
3. Set `status: archived`.
4. Remove it from the approved source register or mark it archived.
5. Check for remaining approved documents that reference it.
6. Run `npm test`.

Never approve a source on behalf of its owner. Never overwrite or delete source history merely to hide a conflict.
