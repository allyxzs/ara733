import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarRng, executarAlvo, fuzz, minimizar, mutar, MUTACOES, parsePedido } from "../src/fuzzer.ts";
import { CONFIG_DEMO, relatorioDemo } from "../src/demo.ts";
import { graficoSVG } from "../src/grafico.ts";

test("demo determinística: seed 733, 2000 bolas, placar exato", () => {
  const r = relatorioDemo();
  assert.deepEqual(r.resultados, { ok: 307, "erro-tratado": 1204, crash: 374, invariante: 115 });
  assert.equal(r.achados.length, 4);
  assert.equal(r.corpus.length, 10);
  assert.deepEqual(fuzz(CONFIG_DEMO), r);
});

test("achados da demo: crash de campo faltando + 3 invariantes", () => {
  const tipos = relatorioDemo().achados.map((a) => `${a.tipo}:${a.mensagem}`);
  assert.match(tipos[0], /^crash:TypeError/);
  assert.ok(tipos.some((t) => t.includes("total não finito")));
  assert.ok(tipos.some((t) => t.includes("fracionária")));
  assert.ok(tipos.some((t) => t.includes("negativo")));
  assert.equal(relatorioDemo().achados[0].exemploMinimizado, "PEDIDO;");
});

test("parser: válido, erro tratado, crash e invariantes", () => {
  assert.equal(parsePedido("PEDIDO;cafe;2;1500").totalCentavos, 3000);
  assert.equal(executarAlvo("lixo").tipo, "erro-tratado");
  assert.equal(executarAlvo("PEDIDO;cafe").tipo, "crash");
  assert.equal(executarAlvo("PEDIDO;cafe;-1;1500").tipo, "invariante");
  assert.equal(executarAlvo("PEDIDO;cafe;1;1e309").tipo, "invariante");
  assert.equal(executarAlvo("PEDIDO;;1;100").mensagem, "item vazio");
});

test("mutações cobrem os seis tipos e são reproduzíveis", () => {
  const rng = criarRng(42);
  const vistas = new Set<string>();
  for (let i = 0; i < 600; i++) vistas.add(mutar("PEDIDO;cafe;2;1500", rng).mutacao);
  assert.deepEqual([...vistas].sort(), [...MUTACOES].sort());
  assert.equal(mutar("PEDIDO;cafe;2;1500", criarRng(7)).mutada,
    mutar("PEDIDO;cafe;2;1500", criarRng(7)).mutada);
});

test("minimização preserva a assinatura e encurta", () => {
  const entrada = "PEDIDO;bolo de cenoura;1";
  const min = minimizar(entrada, "crash:TypeError: Cannot read properties of undefined (reading 'trim')");
  assert.ok(min.length < entrada.length);
  assert.equal(executarAlvo(min).tipo, "crash");
});

test("config da demo é idêntica ao exemplo", () => {
  const exemplo = JSON.parse(readFileSync(new URL("../exemplo/config.json", import.meta.url), "utf8"));
  assert.deepEqual(exemplo, CONFIG_DEMO);
});

test("seed diferente muda a campanha; limites são respeitados", () => {
  assert.notDeepEqual(fuzz({ seed: 1, iteracoes: 200 }).resultados,
    fuzz({ seed: 2, iteracoes: 200 }).resultados);
  assert.equal(fuzz({ iteracoes: 0 }).iteracoes, 1);
});

test("gráfico determinístico e igual ao asset", () => {
  assert.equal(graficoSVG(), graficoSVG());
  assert.equal(readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8"), graficoSVG());
});
