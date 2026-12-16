import { test } from "node:test";
import assert from "node:assert/strict";
import { criarServidor } from "../src/servidor.ts";

test("health, demo e fuzz via API", async () => {
  const srv = criarServidor();
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const porta = (srv.address() as { port: number }).port;
  try {
    const health = await (await fetch(`http://127.0.0.1:${porta}/api/health`)).json() as any;
    assert.equal(health.agente, "ara733");
    assert.equal(health.porta, 7330);
    const demo = await (await fetch(`http://127.0.0.1:${porta}/api/demo`)).json() as any;
    assert.equal(demo.resultados.crash, 374);
    assert.equal(demo.achados.length, 4);
    const campanha = await (await fetch(`http://127.0.0.1:${porta}/api/fuzz`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seed: 733, iteracoes: 2000 }),
    })).json() as any;
    assert.deepEqual(campanha.resultados, demo.resultados);
    const pagina = await (await fetch(`http://127.0.0.1:${porta}/`)).text();
    assert.match(pagina, /Fuzzer/);
    assert.match(pagina, /flipper/);
  } finally {
    srv.close();
  }
});
