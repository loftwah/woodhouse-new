# Artifacts workspace lifecycle lab

## December comparison

[Issue #281](https://github.com/loftwah/woodhouse-new/issues/281) revisited the [October Git baseline](#what-this-is). Keep ordinary worktrees for preparing two competing changes to one pinned mini-app. Both produced the same portable commits as the simulator and were quicker to start. [Composer #717](https://github.com/loftwah/app-composer/issues/717) could revisit a hosted workspace if a second machine needs to resume an unfinished proposal. That would introduce a storage bill, a location decision, stale credentials and recovery risks. Keep a verified Git bundle and the original base ID as the exit path. GitHub still owns reviews and acceptance.

Run from the repository root with Node 22.19+ and Git 2.32+. The command uses npx to fetch Wrangler 4.177.0 separately from the deployed application. The first invocation can need network access. The simulator uses loopback only and no Cloudflare account.

```sh
pnpm run lab:artifacts:compare
pnpm run lab:artifacts:compare --public-import
```

The second command also imports the fixed public octocat/Hello-World HTTPS example. No other upstream is accepted. The comparison starts the original baseline in disposable storage, then tests identical conflicting edits on the same source commit. It verifies the diff, clone, fetch, push, binding read and restoration after a reset. The only retained output is the console report. Use the separate October command to keep bundles.

### One local run on 23 December 2026

Git 2.50.1 and Wrangler 4.177.0 with `dev --local`, `remote: false` and a fresh persistence directory. Times in milliseconds, excluding dependency installation. Git startup includes the fixture commit. Simulator startup ends when the Worker answers its first authenticated probe.

| Operation | Git | Local Artifacts |
| --- | ---: | ---: |
| Start | 70 | 803 |
| Left and right worktree or fork | 27 / 30 | 143 / 134 |
| Clone after fork | unnecessary | 158 / 136 |
| Export bundle | 18 / 19 | 20 / 15 |
| Restore cleanly | 28 / 25 | 26 / 23 |

The ordinary baseline took 770 ms separately. Both paths restored `45537ba90eaa` and `252b8af22c93` from `43a2e84ef71c`. The two proposals disagree on one line. Merging them raised that conflict. Git rejected a push over the file limit. A failed bundle export left the commit available for retry. Revoked and cross-repository credentials failed. A deliberately supplied hook stayed idle. The public import succeeded. The version guard checks missing and old Git output before startup.

After interrupting the server, we occupied its old Git port. Restart took 674 ms. Re-reading each remote restored access to the same commits. Deleting the left fork twice preserved the right and the source. Resetting only the run’s Artifacts subtree cleared the source and preserved a sibling marker and the restored bundles. The final cleanup removes the disposable root. Never reset a shared Wrangler directory.

The Workflow received create, token creation, token revocation **and push**. Earlier guidance predates local Git events. The observer prints event type, fixture name and Workflow instance only. It never builds or deploys. The comparison waits for each required event independently. Local delivery can lag the Git operation or fail without retry. [Current limitations, pricing and location](../../PLATFORM.md#artifacts) apply separately to hosted decisions.

## October baseline

[Issue #6](https://github.com/loftwah/woodhouse-new/issues/6), reviewed 4 October 2026.

## What this is

An executable proof of the one thing worth checking about Cloudflare Artifacts: does an isolated, task-scoped workspace with a portable Git export work well enough to be worth adopting?

The lifecycle is implemented against a small store interface and exercised over ordinary local Git. Two task workspaces fork the same base, each makes a scoped change, each diff is inspected, each result is exported as a standard Git bundle, each bundle is restored into an empty checkout, the change is verified **there**, and the task refs are cleaned up.

```sh
pnpm run lab:artifacts           # the documented run; prints a report
pnpm run lab:artifacts -- --keep # keep the bundles and checkouts (default: keep)
```

Artefacts land under the ignored private `.release/lab/artifacts-lifecycle/<timestamp>/` and are deleted with `rm -rf` on that directory. Nothing is written outside it, and nothing here is a source file.

## What it proves, and what it does not

**Proves:** fork, scoped change, diff, portable export, restore into a clean checkout, verification in that checkout, provenance (base commit, task identity, result commit) surviving the round trip, retained results surviving workspace deletion, scoped and idempotent cleanup, and that a hook arriving inside a repository is never executed.

**Does not prove:** anything about Cloudflare Artifacts. No Artifacts namespace, binding, token, account or spend was used. The store here is a set of local Git branches, and every record the run prints says so. This is the failure mode the issue warns about — a local run presented as cloud evidence — so the report states its own boundary and the tests assert that each task record is marked as a simulation.

## The operation being improved

Concrete, not general: **starting an isolated task, editing in it, and getting the result back out in a form ordinary Git understands, without leaving anything behind.** In this factory that is what every agent task does. The baseline is `git branch` plus `git bundle`; there is no second scheduler, foreman or control plane here.

Two implementation choices came directly out of writing the tests:

- **Changes are built with Git plumbing against a throwaway index** — `hash-object`, `update-index --cacheinfo`, `write-tree`, `commit-tree`, `update-ref` — rather than by writing the working tree and committing. Nothing checks out, nothing moves HEAD, no hook can run, and the fixture's own working tree still holds the baseline content afterwards. An earlier version wrote the working tree and then tried to repair HEAD; it corrupted the base branch and the tests caught it.
- **Cleanup deletes exactly one ref.** `git update-ref -d refs/heads/task/<id>`, scoped, idempotent, and it leaves every other task's workspace and the base branch alone. A retried start for the same task id lands on the same base commit instead of failing or drifting.

## October decision

The original branch experiment justified keeping Git. The December comparison adds local simulator evidence. Hosted speed, entitlement, durability and recovery remain untested.
