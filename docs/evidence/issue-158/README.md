# Freeze the live Woodhouse loom

Open [Woodhouse](https://woodhouse.loftwah.com/), focus **Freeze motion**, and press Enter. **Resume motion** restarts the same loom. The homepage also led to the real [Bubbles project](https://woodhouse.loftwah.com/projects/bubbles/), [factory story](https://woodhouse.loftwah.com/dispatches/i-didnt-mean-to-build-a-software-factory/) and [Maestro tour](https://maestro.loftwah.com/tour). Browser Back returned to Woodhouse between the stops. [Watch the route replay](https://raw.githubusercontent.com/loftwah/woodhouse-new/main/docs/evidence/issue-158/woodhouse-to-maestro.webm)

| Chromium viewport | Before | Live |
| --- | --- | --- |
| 390 px | [Previous button](loom-before-390.webp) | [Regular](loom-after-390.webp) · [Forced colours](loom-solid-390.webp) |
| 1440 px | [Previous button](loom-before-1440.webp) | [Regular](loom-after-1440.webp) |

The existing button uses one 6 px backdrop region, keeps its 44 px target and fits both measured widths without horizontal overflow. Forced colours produced an unblurred control. On a fresh reduced-motion load the animation control was hidden as expected. Enter to the **Resume motion** label took 8 → 7 ms at 390 px and 4 → 6 ms at 1440 px. These are browser action timings, without a physical-device or renderer throughput claim.

Production source `ccd009bb4d7485a5cd37cf915f40a89a0546a425`, Worker `fbd1f8a6-20e5-46aa-9933-7d861aece77e` at 100%, source fingerprint `sha256:d7efea3f566a843c8c7f75a4e30141e79e5bf21ebd6f4a16490b1873f0efd033`. The guarded public publication took 109.0 seconds, including the build, upload and publication-boundary check. The Mac initially could not materialise another full checkout. APFS clones let the complete build retain all original bytes. The release privacy scan checked 10,280 artifacts and the selected live document returned clean denials on all nine credential paths. [Runtime change](https://github.com/loftwah/woodhouse-new/pull/300) · [Public build identity](https://woodhouse.loftwah.com/build.json)

Woodhouse remains the public record. New platform work lives in Maestro. [Existing lifecycle and wider acceptance](https://github.com/loftwah/woodhouse-new/issues/158#issuecomment-7449177735)
