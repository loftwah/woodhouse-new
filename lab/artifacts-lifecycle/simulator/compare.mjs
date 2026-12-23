import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  copyFileSync,
  rmSync,
  existsSync,
  readFileSync
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { once } from "node:events";
import { runLifecycle } from "../report.mjs";

const root = mkdtempSync(join(tmpdir(), "artifacts-compare-"));
const state = join(root, "state");
const key = randomUUID();
const settings = {
  PATH: process.env.PATH,
  NO_COLOR: "1",
  HOME: root,
  WRANGLER_SEND_METRICS: "false",
  WRANGLER_HIDE_BANNER: "true",
  GIT_TERMINAL_PROMPT: "0",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_AUTHOR_NAME: "Fixture",
  GIT_AUTHOR_EMAIL: "fixture@example.invalid",
  GIT_COMMITTER_NAME: "Fixture",
  GIT_COMMITTER_EMAIL: "fixture@example.invalid",
  GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
  GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z"
};
const events = [],
  timings = {};
let port, server;
const listen = async (wanted = 0) => {
  const s = createServer((socket) => socket.destroy());
  s.listen(wanted, "127.0.0.1");
  await once(s, "listening");
  return s;
};
const stop = async () => {
  if (!server || server.exitCode !== null || server.signalCode) return;
  const child = server;
  const closed = once(child, "close", { signal: AbortSignal.timeout(8000) });
  child.kill("SIGTERM");
  await closed;
};
const request = async (op, name = "source", extra = {}) => {
  const response = await fetch("http://127.0.0.1:" + port + "/", {
    method: "POST",
    redirect: "error",
    headers: { "x-lab-key": key },
    body: JSON.stringify({ namespace: "lab-default", op, name, ...extra }),
    signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) throw new Error("Worker status " + response.status);
  return response.json();
};
async function binding(...args) {
  for (let tries = 0; tries < 30; tries++) {
    const result = await request(...args);
    if (!result?.error) {
      if (["info", "create", "fork"].includes(args[0])) remote(result.remote);
      return result;
    }
    if (!["FORK_IN_PROGRESS", "IMPORT_IN_PROGRESS", "CREATE_IN_PROGRESS"].includes(result.error))
      throw new Error(args[0] + " " + result.error);
    await sleep(100);
  }
  throw new Error("Repository not ready");
}
async function start() {
  const socket = await listen();
  port = socket.address().port;
  socket.close();
  server = spawn(
    "wrangler",
    [
      "dev",
      "--local",
      "--ip",
      "127.0.0.1",
      "--port",
      String(port),
      "--persist-to",
      state,
      "--no-show-interactive-dev-session"
    ],
    { cwd: root, env: settings, stdio: ["ignore", "pipe", "pipe"] }
  );
  for (const stream of [server.stdout, server.stderr]) {
    stream.setEncoding("utf8");
    let pending = "";
    stream.on("data", (chunk) => {
      const lines = (pending + chunk).split("\n");
      pending = lines.pop();
      for (const line of lines) {
        const event = line.match(/LAB_RECEIPT (\{.*\})/);
        if (!event) continue;
        try {
          const { type, repo, instance } = JSON.parse(event[1]);
          if (
            /^cf\.artifacts\.repo\.[a-z.]+$/.test(type) &&
            ["source", "left", "right", "sample"].includes(repo) &&
            /^[a-f0-9-]{36}$/.test(instance)
          )
            events.push({ type, repo, instance });
        } catch {
          /* A partial log line cannot satisfy the Workflow check. */
        }
      }
    });
  }
  for (let tries = 0; tries < 120; tries++) {
    if (server.exitCode !== null) break;
    try {
      if (await binding("ready")) return;
    } catch {}
    await sleep(100);
  }
  throw new Error("Local Worker never became ready");
}
async function measured(label, fn) {
  const start = performance.now(),
    value = await fn();
  timings[label] = Math.round(performance.now() - start);
  return value;
}
function cmd(cwd, args, token, fail = false) {
  const env = { ...settings };
  if (token)
    Object.assign(env, {
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "http.extraHeader",
      GIT_CONFIG_VALUE_0: "Authorization: Bearer " + token
    });
  const r = spawnSync(
    "git",
    ["-c", "core.hooksPath=/dev/null", "-c", "http.followRedirects=false", ...args],
    { cwd, env, timeout: 20000, encoding: "utf8" }
  );
  if (r.error || r.status === null || fail === (r.status === 0))
    throw new Error("git " + args[0] + (fail ? " should have failed" : " failed"));
  return r.stdout.trim();
}
function remote(url) {
  const u = new URL(url);
  if (
    u.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(u.hostname) ||
    !u.port ||
    u.hash ||
    u.username ||
    u.password ||
    u.search
  )
    throw new Error("Expected an uncredentialled loopback Git remote");
  return url;
}
function version(raw) {
  const match = raw?.match(/^git version (\d+)\.(\d+)/);
  if (!match || Number(match[1]) < 2 || (Number(match[1]) === 2 && Number(match[2]) < 32))
    throw new Error("Install Git 2.32+ on PATH");
}
async function main() {
  const git = spawnSync("git", ["--version"], {
    cwd: root,
    env: settings,
    encoding: "utf8"
  }).stdout?.trim();
  version(git);
  assert.throws(() => version(undefined));
  assert.throws(() => version("git version 2.31"));
  const wrangler = spawnSync("wrangler", ["--version"], {
    cwd: root,
    env: settings,
    encoding: "utf8"
  }).stdout?.trim();
  assert.equal(wrangler, "4.177.0");
  console.log({ git, wrangler, backend: "local only", account: "none" });
  for (const file of ["wrangler.json", "worker.ts"])
    copyFileSync(join(import.meta.dirname, file), join(root, file));
  writeFileSync(join(root, ".dev.vars"), "LAB_KEY=" + key, { mode: 0o600 });
  const baseline = await measured("ordinarySuite", () =>
    runLifecycle({ root: join(root, "ordinary") })
  );
  assert.deepEqual(baseline.failingChecks, []);
  console.log({
    backend: "ordinary Git",
    verifiedTasks: baseline.tasks.length,
    digest: baseline.digest
  });
  const seed = join(root, "seed");
  const commit = (where, line) => {
    writeFileSync(join(where, "line.txt"), line + "\n");
    cmd(where, ["add", "line.txt"]);
    cmd(where, ["commit", "-qm", line]);
    return cmd(where, ["rev-parse", "HEAD"]);
  };
  const sha = await measured("gitStart", () => {
    cmd(root, ["init", "-q", "-b", "main", seed]);
    const marker = join(root, "hook-ran");
    writeFileSync(join(seed, ".git/hooks/pre-commit"), '#!/bin/sh\ntouch "' + marker + '"\n', {
      mode: 0o700
    });
    return commit(seed, "source");
  });
  assert(!existsSync(join(root, "hook-ran")));
  const results = [];
  function roundtrip(kind, name, task) {
    const target = join(root, kind + "-" + name + ".bundle");
    const result = cmd(task, ["rev-parse", "HEAD"]);
    const diff = cmd(task, ["diff", "--no-color", sha, result, "--", "line.txt"]);
    assert(diff.includes("-source") && diff.includes("+" + name));
    cmd(task, ["bundle", "create", join(root, "missing", "bad.bundle"), "HEAD"], null, true);
    assert.equal(cmd(task, ["rev-parse", "HEAD"]), result);
    measuredSync(kind + "Export-" + name, () => cmd(task, ["bundle", "create", target, "HEAD"]));
    const restored = join(root, kind + "-clean-" + name);
    measuredSync(kind + "Restore-" + name, () => cmd(root, ["clone", "--quiet", target, restored]));
    assert.equal(cmd(restored, ["rev-parse", "HEAD"]), result);
    assert.equal(cmd(restored, ["rev-parse", "HEAD^"]), sha);
    assert.equal(readFileSync(join(restored, "line.txt"), "utf8"), name + "\n");
    results.push({ kind, name, sha, result, diff });
  }
  function measuredSync(label, fn) {
    const start = performance.now();
    const value = fn();
    timings[label] = Math.round(performance.now() - start);
    return value;
  }
  for (const name of ["left", "right"]) {
    const task = join(root, "git-" + name);
    measuredSync("gitFork-" + name, () => cmd(seed, ["worktree", "add", "-qb", name, task, sha]));
    commit(task, name);
    roundtrip("git", name, task);
  }
  assert.equal(cmd(seed, ["rev-parse", "HEAD"]), sha);
  assert.notEqual(results[0].result, results[1].result);
  const left = join(root, "git-left");
  cmd(left, ["merge", "--no-commit", "right"], null, true);
  assert.equal(cmd(left, ["diff", "--name-only", "--diff-filter=U"]), "line.txt");
  cmd(left, ["merge", "--abort"]);
  await measured("simStart", start);
  assert.equal((await request("create", "source", { namespace: "wrong" })).error, "outside-lab");
  assert.equal(
    (await request("import", "sample", { url: "file:///tmp/not-a-repo" })).error,
    "unapproved-url"
  );
  const denied = await fetch("http://127.0.0.1:" + port + "/", {
    method: "POST",
    redirect: "error"
  });
  assert.equal(denied.status, 403);
  const base = await binding("create");

  assert.throws(() => remote("https://example.invalid/"));
  assert.throws(() => remote("http://127.0.0.1/"));
  assert.throws(() => remote("http://user@127.0.0.1/"));
  assert.equal((await request("create")).error, "ALREADY_EXISTS");
  cmd(seed, ["push", "-q", base.remote, "main"], base.token);
  const minted = await binding("token");
  const ref = (url, token) =>
    cmd(root, ["ls-remote", remote(url), "refs/heads/main"], token).split("\t")[0];
  assert.equal(ref(base.remote, minted.plaintext), sha);
  assert.equal(await binding("revoke", "source", { id: minted.id }), true);
  cmd(root, ["ls-remote", base.remote], minted.plaintext, true);
  assert.equal(ref(base.remote, base.token), sha);
  const forks = {};
  for (const name of ["left", "right"]) {
    const task = join(root, name);
    const fork = await measured("simFork-" + name, () => binding("fork", name));
    forks[name] = fork;

    assert.equal((await request("fork", name)).error, "ALREADY_EXISTS");
    cmd(root, ["ls-remote", fork.remote], base.token, true);
    measuredSync("simClone-" + name, () =>
      cmd(root, ["clone", "-q", fork.remote, task], fork.token)
    );
    assert.equal(cmd(task, ["rev-parse", "HEAD"]), sha);
    const result = commit(task, name);
    cmd(task, ["push", "origin", "main"], fork.token);
    cmd(task, ["fetch", "origin"], fork.token);
    assert.equal(ref(fork.remote, fork.token), result);
    assert.equal(await binding("read", name), name + "\n");
    roundtrip("sim", name, task);
    assert.equal(result, results.find((r) => r.name === name && r.kind === "git").result);
  }
  const big = join(root, "left");
  writeFileSync(join(big, "big"), Buffer.alloc(32 * 1024 * 1024 + 1));
  cmd(big, ["add", "big"]);
  cmd(big, ["commit", "-qm", "oversize"]);
  cmd(big, ["push", "origin", "main"], forks.left.token, true);
  assert.equal(ref(forks.left.remote, forks.left.token), results[0].result);
  assert.equal(ref(base.remote, base.token), sha);
  const required = ["created", "token.created", "token.revoked", "pushed"];
  for (
    let wait = 0;
    wait < 70 &&
    !required.every((t) =>
      events.some((e) => e.type === "cf.artifacts.repo." + t && e.repo === "source")
    );
    wait++
  )
    await sleep(100);
  console.log({ events });

  for (const t of required)
    assert(
      events.some((e) => e.type === "cf.artifacts.repo." + t && e.repo === "source" && e.instance),
      "missing " + t
    );
  if (process.argv.includes("--public-import")) {
    const imported = await request("import", "sample", {
      url: "https://github.com/octocat/Hello-World.git"
    });
    console.log({ publicImport: imported.error ?? imported.name });
    if (!imported.error) {
      assert.equal((await binding("info", "sample")).name, "sample");
      await binding("delete", "sample");
    }
  } else console.log("Public HTTPS import skipped");
  await stop();
  const busy = await listen(Number(new URL(base.remote).port));
  try {
    await measured("simRestart", start);
    const refreshed = await binding("info");
    assert.notEqual(new URL(remote(refreshed.remote)).port, new URL(base.remote).port);
    assert.equal(ref(refreshed.remote, base.token), sha);
    for (const name of ["left", "right"]) {
      const info = await binding("info", name);
      cmd(join(root, name), ["remote", "set-url", "origin", remote(info.remote)]);
      cmd(join(root, name), ["fetch", "origin"], forks[name].token);
    }
    assert.equal(await binding("delete", "left"), true);
    const repeat = await request("delete", "left");
    assert(repeat === false || repeat.error === "NOT_FOUND");
    assert.equal(await binding("read", "right"), "right\n");
    assert.equal(await binding("read"), "source\n");
    await binding("delete", "right");
  } finally {
    busy.close();
    await stop();
  }
  writeFileSync(join(state, "sibling"), "keep");
  rmSync(join(state, "v3/artifacts"), { recursive: true });
  await start();
  assert.equal((await request("info")).error, "NOT_FOUND");
  assert.equal(readFileSync(join(state, "sibling"), "utf8"), "keep");
  for (const { kind, name, result } of results)
    assert.equal(cmd(join(root, kind + "-clean-" + name), ["rev-parse", "HEAD"]), result);
  console.log(JSON.stringify({ timings, results, checks: "passed" }));
}
async function cleanup() {
  await stop();
  rmSync(root, { recursive: true, force: true });
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await cleanup();
    process.exit(signal === "SIGINT" ? 130 : 143);
  });
try {
  await main();
} finally {
  await cleanup();
}
