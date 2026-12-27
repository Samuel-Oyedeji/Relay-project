const limits = new Map();
setInterval(() => limits.clear(), 3600000).unref();
export async function gateway(req, res) {
  const key = req.ip;
  const count = limits.get(key) || 0;
  if (count >= 180)
    return res.status(429).type("text").send("Hourly model limit reached.");
  limits.set(key, count + 1);
  const otari = process.env.OTARI_API_KEY;
  const url = otari
    ? otari.startsWith("otk_v1_eu_")
      ? "https://eu.api.otari.ai/api/v1"
      : "https://api.otari.ai/api/v1"
    : "http://127.0.0.1:18765/v1";
  const { messages, tools } = req.body;
  if (!Array.isArray(messages)) return res.sendStatus(400);
  const body = {
    messages,
    tools,
    stream: true,
    model: otari ? process.env.OTARI_MODEL : "qwen2.5-0.5b",
    temperature: 0,
    max_tokens: 160,
    stream_options: { include_usage: true },
  };
  if (
    otari &&
    messages.at(-1)?.role === "user" &&
    tools?.length === 1 &&
    tools[0].function?.name === "website_read_state"
  )
    body.tool_choice = "required";
  if (!otari) {
    const requested =
      /^(?:please )?(?:open|record|start) (?:a |the )?(?:rescue )?review/i.test(
        messages.at(-1)?.content || "",
      );
    const read = tools?.find(
      (t) =>
        t.function.name ===
        (requested ? "website_review_rescue" : "website_read_state"),
    );
    if (read && messages.at(-1).role === "user") {
      body.tools = [read];
      body.tool_choice = "required";
    } else if (messages.at(-1).role === "tool") {
      delete body.tools;
      body.messages = [
        {
          role: "system",
          content:
            "Use only the provided site result. If free is present state the free spaces in packs. Otherwise summarize the donation or review. One short sentence. Do not mention numeric times.",
        },
        { role: "user", content: messages.at(-1).content },
      ];
      body.max_tokens = 48;
    }
  }
  try {
    const r = await fetch(url + "/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(otari ? { Authorization: "Bearer " + otari } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw Error("Model returned " + r.status);
    res.type("text/event-stream");
    for await (const chunk of r.body) res.write(chunk);
    res.end();
  } catch (e) {
    console.error(String(e));
    if (!res.headersSent) res.status(503).type("text");
    res.end(
      "Inference unavailable. Start the local model or configure the Otari gateway.",
    );
  }
}
