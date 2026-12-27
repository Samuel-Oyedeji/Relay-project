export async function registerActions(actions) {
  const manifest = await fetch("/agent-manifest.json").then((r) => r.json());
  const bridge = location.pathname.startsWith("/bridge/");
  const inputSchema = {
    type: "object",
    properties: {},
    additionalProperties: false,
  };
  actions.register({
    name: "read_state",
    description:
      "Check current free meal spaces, intake deadline and capacity version. Times in minutes after midnight in Lagos.",
    effect: "read",
    availability: bridge ? "bridge" : "local-only",
    callerOrigins: manifest.allowed_peers,
    inputSchema,
    execute: async () => {
      const r = await fetch("/api/offer");
      if (!r.ok) throw Error("No response from owner");
      const data = await r.json();
      if (!bridge && data.id === 0) return window.donation || data;
      return data;
    },
  });
  if (!bridge)
    actions.register({
      name: "review_rescue",
      description:
        "Record a timestamped review in this workspace and open the review panel. No reservation will be made.",
      effect: "irreversible",
      inputSchema,
      execute: async () => {
        const r = await fetch("/api/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (!r.ok) throw Error("Review could not be saved");
        window.dispatchEvent(new Event("review-rescue"));
        return r.json();
      },
    });
}
