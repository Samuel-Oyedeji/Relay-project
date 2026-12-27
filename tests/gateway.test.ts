import { test } from "node:test";
import assert from "node:assert/strict";
import { gateway, modelName } from "../backend/gateway.mjs";

test("OpenRouter uses server credentials and model and streams required tool calls", async (t) => {
  const env = { ...process.env };
  t.after(() => {
    for (const key of ["OPENROUTER_API_KEY", "OPENROUTER_MODEL"]) {
      if (env[key] === undefined) delete process.env[key];
      else process.env[key] = env[key];
    }
  });
  delete process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_MODEL = "unused";
  assert.equal(modelName(), "qwen2.5-0.5b");
  process.env.OPENROUTER_API_KEY = "test-only";
  delete process.env.OPENROUTER_MODEL;
  assert.equal(modelName(), "openai/gpt-4.1-mini");
  process.env.OPENROUTER_MODEL = "example/tool-model";
  const stream = 'data: {"choices":[]}\n\ndata: [DONE]\n\n';
  const upstream = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(stream),
  );
  const tools = [
    { type: "function", function: { name: "website_read_state" } },
  ];
  const messages = [{ role: "user", content: "What is available?" }];
  let result = "";
  await gateway(
    { ip: "local", body: { messages, tools, model: "client-override" } },
    {
      type: (type) => assert.equal(type, "text/event-stream"),
      write: (chunk) => (result += Buffer.from(chunk).toString()),
      end: () => {},
    },
  );
  const [url, init] = upstream.mock.calls[0].arguments;
  assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(init.headers.Authorization, "Bearer test-only");
  const request = JSON.parse(init.body);
  assert.equal(request.model, "example/tool-model");
  assert.equal(request.stream, true);
  assert.equal(request.tool_choice, "required");
  assert.equal(request.provider.require_parameters, true);
  assert.deepEqual(request.tools, tools);
  assert.equal(result, stream);
});
