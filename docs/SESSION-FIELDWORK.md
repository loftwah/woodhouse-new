# What survived the interruption?

Historical correction to [Woodhouse #278](https://github.com/loftwah/woodhouse-new/issues/278), 24 December 2026 UTC. [App Composer](https://github.com/loftwah/app-composer) now owns shared work.

During the [Fighter pilot](https://github.com/loftwah/woodhouse-new/issues/278) the agent stopped polling for two minutes. The same Vite process served the same build when the observer returned. The integrated release then failed a type check. The terminal could tell us the preview was alive. Only the release check could tell us what shipped.

## Which layer answered the question?

- [Rex](https://www.superlogical.com/rex/docs/reference/cli) connects a terminal client to a server on an available host. A remote connection needs an approved target, transport and user. The [changelog](https://www.superlogical.com/rex/changelog) lists Server 1.1.0-preview.4 on 23 December. That is a published preview, with no matching installation verified here.
- [Shed](https://github.com/fungi-computer/shed/blob/b8ef0029270b9739ae85662cd36a35860d963c75/src/computers/processes-tab.tsx#L41-L65) distinguishes interruption from an ordinary failure and can tell the reader when a Computer slept. [Fungi Computer](https://docs.fungi.computer/guides/use-computers) owns process state. A hosted machine can keep files and bounded output after sleep while the running process ends. Check the selected Computer's state and process list before trying to attach. [Computer source](https://github.com/fungi-computer/computer/tree/2812d3eed2e38c2d641187fb1302ecf0516133f0) distinguishes process records from terminal sessions.
- A Studio receipt answers whether a save succeeded after the browser lost its response. A GitHub integration and live identity check answer what shipped. Neither answer follows from a terminal saying done. [Levi's correction](https://gist.github.com/liltechnomancer/29f9e94f05c80bde0fc27e21f2b941b5) separates all three concerns. Keep Fungi Agent status with its existing owner.

## A second observation on Fighter

On an Apple silicon Mac the agent checked [Fighter](https://fighter.loftwah.com/) release 64e073a7 while working on the Watch Fight results screen. The same release reached nine live results across three clients. The timings below measure **local HTML identity** alone. They exclude release, browser rendering and play.

| Trial | Launch to matching HTML | Three further reads |
|---|---:|---:|
| 1, observer returned after 16 seconds | 572.6 ms | 9.0, 2.0, 3.5 ms |
| 2, immediate | 299.8 ms | 67.2, 125.3, 79.3 ms |
| 3, immediate | 215.8 ms | 26.3, 211.3, 77.8 ms |

Each trial used a clean, already installed checkout, Vite 8.3.6 and one loopback port. A second shell checked the same revision during the first observer gap. No human action was needed. All three trials rejected the prior release identity. The launcher interrupted only its own child and confirmed the listener disappeared after each run. Keeping a ready preview avoided a restart. The later reads varied enough that these numbers cannot estimate any Rex advantage.

To repeat from that checkout with an unused port, start the timer immediately before launching `mise exec -- node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4396 --strictPort`. Poll for the listener every 20 ms. Time the first successful GET and three separate subsequent GETs with a monotonic clock. Match the `loftwah-fighter-build` meta value against `git rev-parse HEAD` and reject the previous release `bdb4ca39`. On the first trial leave a 16-second gap before the three reads. Stop the foreground process with Ctrl-C. Check that the listener is gone before starting again. This measured an observer returning to a running process. It did not exercise client detach, login replacement, chat restart or host restart.

## Which integration would change that result?

The Mac exposed no Rex, Fungi or Oyster CLI, no selected Rex block and no approved host. The shared Rex skill was absent. No installs, hook changes, remote connections or paid calls were made.

1. On an existing approved Rex host the [discovery API](https://www.superlogical.com/rex/docs/automate/server-api) can list methods with `rex api list --json`, describe a method and identify the server with `rex api call server.version`. Match the selected session explicitly. `rex events --session NAME --json` follows newline-delimited events until disconnect or interruption. Its connection timeout doesn't limit stream duration. Missing updates mean unknown.
2. The [skill guide](https://www.superlogical.com/rex/docs/automate/agent-skill) documents read-only `rex skill status` and `rex skill setup --dry-run --project --agent codex`. Project scope changes the target from account to checkout. Agent selection narrows discovery. Codex and OpenCode share `~/.agents/skills/rex` at account scope. Claude uses its own skills directory. OpenCode has no Rex hook. Codex tracks hook positions, so even removal can affect later approvals. Leave foreign copies alone. Inspect existing and older copies before a scoped removal of Rex-managed files. No force or blanket setup.
3. [OSC 7501](https://www.superlogical.com/rex/docs/build/program-status) reports replace status by ID. State is required. Kind, progress and ID can be absent. Treat displayed text as untrusted. Never infer progress or take an approval action from a report. No third-party agent on a compatible terminal showed a gap here, so no emitter or parser was added.

On Composer revision [2f3bc88b](https://github.com/loftwah/app-composer/tree/2f3bc88b/benchmarks/operations/session-observation), `node --test benchmarks/operations/session-observation/contract.test.mjs` passed four checks on Node 26.14.0. One launched a real local regression test and observed exit. Three used synthetic observations covering wrong scope, stale or untrusted input, permission questions, missing events, duplicates, loss, restart and revocation. They test the projection. Real OS user isolation, permission denial, malformed terminal input, unavailable remote hosts and reconnection still lack live Rex evidence.

## Disposition

Each decision adds zero services and zero incremental spend. There is no measured remote price or token comparison. Only reconsider a client when an approved existing host lets an observer diagnose a real interruption faster than the owning tool.

| Owner | Decision | Evidence or missing prerequisite |
|---|---|---|
| [Composer #691](https://github.com/loftwah/app-composer/issues/691#issuecomment-7881826230) | Defer | The signed-in board works from GitHub. No approved session for a comparison. |
| [Studio #197](https://github.com/loftwah/composer-media-studio/issues/197#issuecomment-7075067007) | Defer | Retry reused the save receipt and one asset after a dropped response. Keep the receipt. |
| [Fighter pilot #429](https://github.com/loftwah/woodhouse-new/issues/278) | Keep local runner | The returning observer recovered the exact build. A Rex comparison needs an authorised host. |
| [Bubbles](https://bubbles.loftwah.com/) | Defer | A full 399-shot spectator replay matched after pause. No terminal gap observed. |
| [Shoalshot](https://shoalshot.loftwah.com/) | Defer | Replay divergence needs game checkpoints. Session state cannot reconstruct accepted shots. |
| [Protocol 11](https://protocol11.loftwah.com/) | Defer | Paused browser reloads recovered two-, three- and four-seat deals. No missing terminal signal identified. |
| [MAX](https://max.loftwah.com/) | Defer | No authorised device session comparison. A terminal cannot supply device permissions. |
| [Woodhouse #278](https://github.com/loftwah/woodhouse-new/issues/278) | Reject rollout | Preserve the historical record. No new shared installer, session adapter or product mandate. |

The [fieldwork issue](https://github.com/loftwah/woodhouse-new/issues/278) owns the last five rows. No game or device integration was commissioned.
