export const routerUrl = "https://openrouter.ai/api/v1";
export function modelName() {
  return process.env.OPENROUTER_API_KEY
    ? process.env.OPENROUTER_MODEL || "openai/gpt-4.1-mini"
    : "qwen2.5-0.5b";
}
const limits = new Map();
setInterval(() => limits.clear(), 3600000).unref();
export async function gateway(req, res) {
  const key = req.ip;
  const count = limits.get(key) || 0;
  if (count >= 180)
    return res.status(429).type("text").send("Hourly model limit reached.");
  limits.set(key, count + 1);
  const apiKey = process.env.OPENROUTER_API_KEY;
  const url = apiKey ? routerUrl : "http://127.0.0.1:18765/v1";
  const { messages, tools } = req.body;
  if (!Array.isArray(messages)) return res.sendStatus(400);
  const body = {
    messages,
    tools,
    ...(apiKey && tools?.length
      ? { provider: { require_parameters: true } }
      : {}),
    stream: true,
    model: modelName(),
    temperature: 0,
    max_tokens: 160,
    stream_options: { include_usage: true },
  };
  if (
    apiKey &&
    messages.at(-1)?.role === "user" &&
    tools?.length === 1 &&
    tools[0].function?.name === "website_read_state"
  )
    body.tool_choice = "required";
  if (!apiKey) {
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
        ...(apiKey ? { Authorization: "Bearer " + apiKey } : {}),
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
      "Inference unavailable. Start the local model or configure the OpenRouter gateway.",
    );
  }
}
