# Keep Woodhouse on the publication release path

On 23 December 2026 the preview Worker built with `cf --mode preview` identified itself as production. The two targets had different database and cache bindings. A successful build alone would have given the operator the wrong answer about which site they were checking.

Keep [the reading release](../scripts/deploy-publication.mjs) on Wrangler 4.158.0. The [preservation assessment](https://github.com/loftwah/woodhouse-new/issues/304) leaves the live journal, domains, backups and publication controls in place. The normal editorial deployment still requires its own acceptance and recovery evidence.

## What the trial showed

The [starting revision](https://github.com/loftwah/woodhouse-new/commit/5f6e18488462693bf780556115bc68b011f78c92) matched the live production digest. All 235 tests passed before and after the migration trial. The existing production build passed the privacy scan across 10,280 files. Its dry run used the generated server configuration. Pointing Wrangler straight at the repository configuration failed to resolve Astro virtual modules.

1. In a disposable checkout, run `pnpm install --frozen-lockfile` and `cf migrate --dry-run --wrangler-config wrangler.jsonc`. With cf 1.1.0, exit 1 identified a required change. Vite can choose production by default.
2. The local migration installed cf 1.3.0, Vite plugin 2.2.3 and a new major version of the Astro adapter. The trial renamed the production case to `publication` and kept preview as the default. No secret values were transferred.
3. Running `pnpm exec cf dev --mode preview` exposed the identity mismatch at `/build.json`. Setting `CLOUDFLARE_ENV=preview` for the same command corrected it. The [identity hook](../scripts/build-identity.mjs) reads this variable independently of Vite.
4. Both modes passed `pnpm exec cf build --mode MODE` and `pnpm exec cf deploy --prebuilt --no-provision --dry-run --mode MODE`. The output matched the two Worker names, domains, placement, compatibility settings, D1, KV, R2, loader, scheduled configuration and declared variables. Production retained its read-only flag. No scheduled task ran in production as part of the trial.

## When to reconsider

The current publication helper reads and amends `dist/server/wrangler.json` before upload. The candidate produces `.cloudflare/output/v1/workers/default/worker.config.json`. The existing [privacy check](../scripts/check-build-privacy.mjs) scans `dist`, and the [source digest](../scripts/source-digest.mjs) omits the new configuration. A direct swap would leave the upload outside the checked tree. The existing [preview default](../scripts/pin-default-wrangler-config.mjs) and [D1 backup](../scripts/backup-d1.mjs) also rely on Wrangler.

Revisit during an approved maintenance window. Verify the exact uploaded tree, enforce read-only mode on both publication targets, rehearse recovery with the correct database and compare the live identity with the preview receipt. Keep the old configuration and last verified publication available until then. The trial ended by discarding the candidate configuration, restoring the locked install and matching the production digest again. No remote rollback was needed.
