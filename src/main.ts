import { readFileSync } from "node:fs";
import { fuzz, type ConfigFuzz } from "./fuzzer.ts";
import { relatorioDemo, resumoTexto } from "./demo.ts";
import { graficoSVG } from "./grafico.ts";
import { servir, PORTA } from "./servidor.ts";

export const VERSAO = "1.0.0";

const USO = `ARA 733 — Fuzzer (máquina de pinball caótica)
Entradas caóticas para encontrar crashes antes dos usuários. Nada sai da máquina.

Uso:
  ara733 demo                      campanha determinística (seed 733, 2000 bolas)
  ara733 fuzz [config.json]        campanha da config (seed/iteracoes/sementes)
  ara733 fuzz --seed 42 --iteracoes 5000
  ara733 grafico                   SVG do placar da demo (stdout)
  ara733 serve                     interface web em http://127.0.0.1:${PORTA}
  ara733 --version | --help
`;

const [comando, ...resto] = process.argv.slice(2);
switch (comando) {
  case undefined:
  case "--help":
  case "-h":
    process.stdout.write(USO);
    break;
  case "--version":
  case "-v":
    console.log("ara733", VERSAO);
    break;
  case "demo":
    process.stdout.write(resumoTexto(relatorioDemo()));
    break;
  case "grafico":
    process.stdout.write(graficoSVG());
    break;
  case "serve":
    servir();
    break;
  case "fuzz": {
    const config: Partial<ConfigFuzz> = {};
    const arquivo = resto.find((a) => !a.startsWith("--") && a.endsWith(".json"));
    if (arquivo) Object.assign(config, JSON.parse(readFileSync(arquivo, "utf8")) as Partial<ConfigFuzz>);
    const iSeed = resto.indexOf("--seed");
    if (iSeed >= 0) config.seed = Number(resto[iSeed + 1]);
    const iIter = resto.indexOf("--iteracoes");
    if (iIter >= 0) config.iteracoes = Number(resto[iIter + 1]);
    process.stdout.write(resumoTexto(fuzz(config)));
    break;
  }
  default:
    console.error("comando desconhecido:", comando);
    process.stdout.write(USO);
    process.exit(1);
}
