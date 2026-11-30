# VPS update after f7aba8a

This procedure is prepared for the operator. No VPS commands, migrations, catalogue publication or production payments were executed during local validation.

## Changes

- Passenger-price editing requires an explicit journey, including direction/return flag and duration. It never selects a route by passenger band alone or invents a first journey. Updates and removals target explicit route IDs; new bands inherit the selected journey's metadata. Price edits use an explicit save action. Existing prices and booking/payment snapshots are not rewritten by deployment.
- Route image upload controls are removed. Existing stored photos and the additive image column remain supported and are not cleared when editing a fare. Destination and website-content image editing are retained.
- Release pruning is dry-run by default, requires an explicit rollback release and deletes only explicitly selected candidates. Unselected releases, including builds not yet activated, are always retained. No timestamp-based guessing remains.
- Prisma 6.19.0 and tsx retain their locked versions but are production dependencies. `slim-release.sh` removes build-only dependencies with lifecycle scripts disabled and verifies both operator tools and the TypeScript runtime needed to load `next.config.ts` remain installed. It still refuses the live release.
- The browser passes passenger count to server-side quoting, so a too-small fare is rejected before checkout as well as during booking creation.

## Required operator sequence

1. Retain the current release and take a verified PostgreSQL backup using the established backup/restore runbook. Record the actual current symlink target as `PREVIOUS`. Check free disk space. Never guess the rollback directory by timestamps.
2. Upload/pull the reviewed code into a **new** `/srv/iceland-taxi/releases/RELEASE` directory. Use Ubuntu x86-64 and Node 22. Do not copy local macOS dependencies/builds or private environment files into it. Build with the existing memory-limited transient systemd procedure and `scripts/vps/build-release.sh`. Set only the public origin at build time. Both `PUBLISH_OFFICIAL_CATALOGUE_ON_START` and `ALLOW_DESTRUCTIVE_SEED` must remain false/absent.
3. Review `prisma/migrations/20261128000000_route_images/migration.sql`: it only adds nullable `Route.imageUrl`. With the protected **owner** migration environment, run:

   ```sh
   node --env-file=/etc/iceland-taxi/migration.env node_modules/prisma/build/index.js migrate status
   node --env-file=/etc/iceland-taxi/migration.env node_modules/prisma/build/index.js migrate deploy
   node --env-file=/etc/iceland-taxi/migration.env node_modules/prisma/build/index.js migrate status
   ```

   Use the actual protected migration-file path if different. Do not print its values. Stop on failures or unexpected migration history; do not reset, seed, push schemas or automatically resolve migrations. This column must exist before candidate startup because published listings select it.
4. No catalogue replacement is needed for these fixes. Do not run the catalogue apply command or enable startup publishing. If a separately approved publication is needed later, use the fingerprint-reviewed procedure in `catalogue-handover.md`. The required CLI tools remain available after slimming.
5. Complete the established isolated smoke/role/quote checks without sending mail, initiating payments or running a second reminder scheduler. Inspect both passenger bands and one-way/return journey prices. Then run `bash scripts/vps/slim-release.sh` only in the candidate release. It does not run migrations or publish data. Recheck that `node_modules/prisma/build/index.js` and `node_modules/tsx/dist/cli.mjs` exist, verify readiness, and activate through the existing Nginx/systemd procedure. Keep port 3002 and private runtime configuration unchanged.
6. After acceptance, preview **only named obsolete releases**:

   ```sh
   bash scripts/vps/prune-old-releases.sh --rollback PREVIOUS --candidate OLD_RELEASE
   ```

   Replace both names with reviewed direct-child directory names, not paths. Add more `--candidate NAME` options only for releases deliberately selected for deletion. Do not select backups or pending builds. Inspect the output, then repeat the identical selection with `--apply`. The command rejects live/rollback directories, symlinks, traversal, invalid names and missing paths. Do not clean releases concurrently with deployment/activation. Never run a general `rm -rf` over the release root.

## Rollback and cleanup boundaries

If candidate acceptance fails, switch back to the explicitly retained previous release following the existing systemd runbook. The nullable added column can stay: old code ignores it. Do not reverse the migration, restore the whole database or overwrite new bookings just to roll back code. No catalogue data was changed by this update. Keep normal database backups and private environment files intact.

Local cache cleanup removes generated Next verification directories and isolated test/cache fixtures after checks. It does not delete source, `.env` files, migration history, `backups/`, `migration-private/`, legacy cPanel archives or user-created `.next.zip`. Removing `.next`/`.next-dev` means local development/build regenerates them; production VPS files are unaffected.

## Local validation

172 fixture tests, TypeScript, affected-file ESLint, shell syntax and an isolated production build passed. Disposable release fixtures prove that pruning leaves live/rollback/pending releases intact and validates all targets before deleting anything. Locked package versions are unchanged. A real production-only dependency prune in an isolated source copy retained Next, the generated Prisma client, Prisma CLI, tsx and TypeScript; the production Next configuration loaded without starting a server. Prisma/tsx version commands passed (tsx's local IPC check required an unsandboxed retry). Validation used macOS/Node 25; target acceptance remains Ubuntu/Node 22. No real database or payment/email service was used.
