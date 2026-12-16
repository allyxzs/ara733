import { relatorioDemo } from "./demo.ts";

// Gráfico determinístico: bumpers do pinball por tipo de resultado da demo.
export function graficoSVG(): string {
  const r = relatorioDemo();
  const tipos: [string, string][] = [
    ["ok", "#37d67a"], ["erro-tratado", "#ffd23f"], ["crash", "#ff3b6b"], ["invariante", "#ff8c42"],
  ];
  const max = Math.max(...tipos.map(([t]) => r.resultados[t]), 1);
  const partes = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360">`,
    `<rect width="720" height="360" fill="#1b1030"/>`,
    `<text x="24" y="36" font-family="monospace" font-size="19" fill="#ffeef7">ARA 733 — placar da campanha (seed ${r.seed})</text>`,
    `<text x="24" y="60" font-family="monospace" font-size="13" fill="#c9a8d8">${r.iteracoes} bolas lançadas · ${r.achados.length} achados · corpus ${r.corpus.length}</text>`,
  ];
  tipos.forEach(([tipo, cor], i) => {
    const cx = 105 + i * 170;
    const raio = 26 + Math.round((r.resultados[tipo] / max) * 44);
    partes.push(`<circle cx="${cx}" cy="185" r="${raio + 10}" fill="none" stroke="${cor}" stroke-width="3" stroke-dasharray="6 5"/>`);
    partes.push(`<circle cx="${cx}" cy="185" r="${raio}" fill="#2a1a47" stroke="${cor}" stroke-width="5"/>`);
    partes.push(`<circle cx="${cx}" cy="185" r="10" fill="${cor}"/>`);
    partes.push(`<text x="${cx}" y="300" text-anchor="middle" font-family="monospace" font-size="14" fill="#ffeef7">${tipo}</text>`);
    partes.push(`<text x="${cx}" y="325" text-anchor="middle" font-family="monospace" font-size="18" fill="${cor}">${r.resultados[tipo]}</text>`);
  });
  partes.push("</svg>", "");
  return partes.join("\n");
}
