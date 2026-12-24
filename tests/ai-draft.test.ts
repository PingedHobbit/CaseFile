import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { emptyCase } from "../lib/case-schema";

test("a draft with too many decoy motives keeps two that differ from the real one", async () => {
  const draft = { ...emptyCase(), motive: "M", decoyMotives: ["D1", "M", "D2", "D3"] };
  const server = createServer((_, res) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(draft) } }] }));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.CHATLLM_API_KEY = "test";
  process.env.CHATLLM_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    const { draftCase } = await import("../lib/ai");
    assert.deepEqual((await draftCase("", "", "")).decoyMotives, ["D1", "D2"]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
