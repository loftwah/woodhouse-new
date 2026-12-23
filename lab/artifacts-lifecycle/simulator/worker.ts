import { WorkflowEntrypoint, type WorkflowEvent } from "cloudflare:workers";

type Receipt = {
  type: string;
  source: { namespace: string; repoName: string };
  metadata: { accountId: string };
};

// Do not log the original event. The comparison only needs the target and instance.
export class Observe extends WorkflowEntrypoint {
  async run(event: WorkflowEvent<Receipt>) {
    const { type, source, metadata } = event.payload;
    if (metadata.accountId !== "local" || source.namespace !== "lab-default") return;
    console.log(
      "LAB_RECEIPT " +
        JSON.stringify({
          type,
          repo: source.repoName,
          instance: event.instanceId
        })
    );
  }
}

const upstream = "https://github.com/octocat/Hello-World.git";
type Body = { op: string; name: string; namespace: string; id?: string; url?: string };

export default {
  async fetch(request: Request, env: { ARTIFACTS: Artifacts; LAB_KEY?: string }) {
    if (
      !env.LAB_KEY ||
      new URL(request.url).hostname !== "127.0.0.1" ||
      request.method !== "POST" ||
      request.headers.has("origin") ||
      request.headers.get("x-lab-key") !== env.LAB_KEY
    )
      return new Response(null, { status: 403 });
    const { op, name, namespace, id, url } = await request.json<Body>();
    const ns = env.ARTIFACTS;
    if (namespace !== "lab-default" || !["source", "left", "right", "sample"].includes(name))
      return Response.json({ error: "outside-lab" });
    try {
      if (op === "ready") return Response.json(true);
      if (op === "create" && name === "source")
        return Response.json(await ns.create(name, { setDefaultBranch: "main" }));
      if (op === "import" && name === "sample") {
        if (url !== upstream) return Response.json({ error: "unapproved-url" });
        const imported = await ns.import({ source: { url, depth: 1 }, target: { name } });
        return Response.json({ name: imported.name });
      }
      if (op === "delete") return Response.json(await ns.delete(name));
      using repo = await ns.get(op === "fork" ? "source" : name);
      if (op === "fork" && ["left", "right"].includes(name))
        return Response.json(await repo.fork(name));
      if (op === "info") return Response.json(await repo.info());
      if (op === "read")
        return Response.json(
          await (await repo.readFile({ ref: "main", path: "line.txt" }))?.text()
        );
      if (op === "token") return Response.json(await repo.createToken("read", 600));
      if (op === "revoke" && id) return Response.json(await repo.revokeToken(id));
      return Response.json({ error: "unexpected-operation" });
    } catch (error) {
      return Response.json({ error: (error as ArtifactsError).code || "binding-error" });
    }
  }
};
