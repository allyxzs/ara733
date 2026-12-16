import { fuzz, SEMENTES_PADRAO, type Relatorio } from "./fuzzer.ts";

// Idêntico a exemplo/config.json (conferido em teste).
export const CONFIG_DEMO = { seed: 733, iteracoes: 2000, sementes: SEMENTES_PADRAO };

export function relatorioDemo(): Relatorio {
  return fuzz(CONFIG_DEMO);
}

function visivel(s: string): string {
  return JSON.stringify(s);
}

export function resumoTexto(r: Relatorio): string {
  const linhas = [
    `Campanha: seed ${r.seed} · ${r.iteracoes} execuções contra o parser de pedidos embutido`,
    `Resultados: ok ${r.resultados.ok} · erro tratado ${r.resultados["erro-tratado"]} · ` +
      `crash ${r.resultados.crash} · invariante violada ${r.resultados.invariante}`,
    `Mutações: ${Object.entries(r.porMutacao).map(([m, n]) => `${m} ${n}`).join(" · ")}`,
    `Corpus de casos interessantes: ${r.corpus.length} entradas · ${r.coberturaAssinaturas} assinaturas distintas`,
    `Achados (${r.achados.length} assinaturas novas de falha):`,
  ];
  for (const a of r.achados) {
    linhas.push(`  [${a.tipo}] ${a.mensagem} — via ${a.mutacao} na iteração ${a.iteracao}`);
    linhas.push(`    exemplo: ${visivel(a.exemplo)}`);
    linhas.push(`    minimizado: ${visivel(a.exemploMinimizado)}`);
  }
  if (r.achados.length === 0) linhas.push("  nenhum crash nem invariante violada nesta campanha");
  return linhas.join("\n") + "\n";
}
