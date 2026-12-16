// ARA 733 — Fuzzer: entradas caóticas, mas reproduzíveis (seed fixa),
// para encontrar crashes antes dos usuários. Só stdlib, tudo local.
//
// O alvo embutido é um parser de pedidos propositalmente parecido com
// código legado real: valida parte da entrada (erros tratados), mas tem
// falhas latentes que o fuzzer deve escancarar:
//   1. campo faltando depois do cabeçalho válido -> TypeError (crash);
//   2. quantidade astronômica -> total Infinity (invariante violada);
//   3. quantidade negativa passa e gera total negativo (invariante).

export class ErroTratado extends Error {}

export interface Pedido { item: string; quantidade: number; precoCentavos: number; totalCentavos: number }

// Formato esperado: "PEDIDO;item;quantidade;precoCentavos"
export function parsePedido(entrada: string): Pedido {
  if (!entrada.startsWith("PEDIDO;")) throw new ErroTratado("cabeçalho ausente");
  const campos = entrada.split(";");
  const item = campos[1].trim();
  const quantidade = Number(campos[2].trim()); // crash se faltar o campo
  const precoCentavos = Number(campos[3].trim()); // crash se faltar o campo
  if (item.length === 0) throw new ErroTratado("item vazio");
  if (Number.isNaN(quantidade) || Number.isNaN(precoCentavos)) {
    throw new ErroTratado("número inválido");
  }
  // BUG latente 2/3: sem checar faixa nem sinal.
  return { item, quantidade, precoCentavos, totalCentavos: quantidade * precoCentavos };
}

export type Resultado =
  | { tipo: "ok"; pedido: Pedido }
  | { tipo: "erro-tratado"; mensagem: string }
  | { tipo: "crash"; mensagem: string }
  | { tipo: "invariante"; mensagem: string; pedido: Pedido };

export function executarAlvo(entrada: string): Resultado {
  try {
    const pedido = parsePedido(entrada);
    if (!Number.isFinite(pedido.totalCentavos)) {
      return { tipo: "invariante", mensagem: "total não finito (Infinity/NaN)", pedido };
    }
    if (pedido.quantidade < 0 || pedido.precoCentavos < 0 || pedido.totalCentavos < 0) {
      return { tipo: "invariante", mensagem: "valor negativo aceito", pedido };
    }
    if (!Number.isInteger(pedido.quantidade)) {
      return { tipo: "invariante", mensagem: "quantidade fracionária aceita", pedido };
    }
    return { tipo: "ok", pedido };
  } catch (e) {
    if (e instanceof ErroTratado) return { tipo: "erro-tratado", mensagem: e.message };
    return { tipo: "crash", mensagem: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
  }
}

// PRNG determinístico (mulberry32): mesma seed, mesma campanha, byte a byte.
export function criarRng(seed: number): () => number {
  let estado = seed >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const MUTACOES = ["bitflip", "insercao", "truncamento", "repeticao", "token-extremo", "delecao"] as const;
export type Mutacao = (typeof MUTACOES)[number];

const TOKENS_EXTREMOS = ["-1", "0", "999999999999999999999", "1e309", "NaN", "Infinity", "0.5", "", ";", "PEDIDO;", "\u0000", "💥"];

export function mutar(entrada: string, rng: () => number): { mutada: string; mutacao: Mutacao } {
  const mutacao = MUTACOES[Math.floor(rng() * MUTACOES.length)];
  if (entrada.length === 0) return { mutada: TOKENS_EXTREMOS[Math.floor(rng() * TOKENS_EXTREMOS.length)], mutacao };
  const pos = Math.floor(rng() * entrada.length);
  switch (mutacao) {
    case "bitflip": {
      const codigo = entrada.charCodeAt(pos) ^ (1 << Math.floor(rng() * 7));
      return { mutada: entrada.slice(0, pos) + String.fromCharCode(codigo) + entrada.slice(pos + 1), mutacao };
    }
    case "insercao": {
      const alfabeto = "ABCXYZ0123456789;.-_ \u0000💥";
      const ch = alfabeto[Math.floor(rng() * alfabeto.length)];
      return { mutada: entrada.slice(0, pos) + ch + entrada.slice(pos), mutacao };
    }
    case "truncamento":
      return { mutada: entrada.slice(0, Math.floor(rng() * entrada.length)), mutacao };
    case "repeticao": {
      const ini = Math.floor(rng() * entrada.length);
      const trecho = entrada.slice(ini, ini + 1 + Math.floor(rng() * 8));
      const vezes = 2 + Math.floor(rng() * 6);
      return { mutada: entrada.slice(0, pos) + trecho.repeat(vezes) + entrada.slice(pos), mutacao };
    }
    case "token-extremo": {
      const token = TOKENS_EXTREMOS[Math.floor(rng() * TOKENS_EXTREMOS.length)];
      const fim = Math.min(entrada.length, pos + 1 + Math.floor(rng() * 6));
      return { mutada: entrada.slice(0, pos) + token + entrada.slice(fim), mutacao };
    }
    case "delecao": {
      const fim = Math.min(entrada.length, pos + 1 + Math.floor(rng() * 6));
      return { mutada: entrada.slice(0, pos) + entrada.slice(fim), mutacao };
    }
  }
}

function assinatura(r: Resultado): string {
  return r.tipo === "ok" ? "ok" : `${r.tipo}:${r.mensagem}`;
}

// Minimização gulosa: encurta o exemplo mantendo a mesma assinatura.
export function minimizar(entrada: string, alvo: string): string {
  let atual = entrada;
  let melhorou = true;
  while (melhorou && atual.length > 1) {
    melhorou = false;
    for (let corte = Math.ceil(atual.length / 2); corte >= 1; corte = Math.floor(corte / 2)) {
      for (let i = 0; i + corte <= atual.length; i++) {
        const candidata = atual.slice(0, i) + atual.slice(i + corte);
        if (candidata.length > 0 && assinatura(executarAlvo(candidata)) === alvo) {
          atual = candidata;
          melhorou = true;
          break;
        }
      }
      if (melhorou) break;
      if (corte === 1) break;
    }
  }
  return atual;
}

export interface Achado {
  assinatura: string; tipo: string; mensagem: string;
  exemplo: string; exemploMinimizado: string; mutacao: string; iteracao: number;
}
export interface ConfigFuzz { seed: number; iteracoes: number; sementes: string[] }
export interface Relatorio {
  seed: number; iteracoes: number;
  resultados: Record<string, number>;
  porMutacao: Record<string, number>;
  achados: Achado[];
  corpus: string[];
  coberturaAssinaturas: number;
}

export const SEMENTES_PADRAO = [
  "PEDIDO;cafe;2;1500",
  "PEDIDO;bolo de cenoura;1;4200",
  "PEDIDO;suco;10;800",
];

export function fuzz(config: Partial<ConfigFuzz> = {}): Relatorio {
  const seed = Math.trunc(config.seed ?? 733);
  const iteracoes = Math.max(1, Math.min(200_000, Math.trunc(config.iteracoes ?? 2000)));
  const sementes = (config.sementes && config.sementes.length > 0 ? config.sementes : SEMENTES_PADRAO)
    .map((s) => String(s).slice(0, 4096));
  const rng = criarRng(seed);
  const corpus: string[] = [...sementes];
  const vistas = new Set<string>();
  const resultados: Record<string, number> = { ok: 0, "erro-tratado": 0, crash: 0, invariante: 0 };
  const porMutacao: Record<string, number> = Object.fromEntries(MUTACOES.map((m) => [m, 0]));
  const achados: Achado[] = [];

  for (const semente of sementes) vistas.add(assinatura(executarAlvo(semente)));

  for (let i = 1; i <= iteracoes; i++) {
    const base = corpus[Math.floor(rng() * corpus.length)];
    const { mutada, mutacao } = mutar(base, rng);
    porMutacao[mutacao]++;
    const r = executarAlvo(mutada);
    resultados[r.tipo]++;
    const sig = assinatura(r);
    if (!vistas.has(sig)) {
      vistas.add(sig);
      // Caso interessante: caminho novo entra no corpus e vira base de mutação.
      if (corpus.length < 64) corpus.push(mutada);
      if (r.tipo === "crash" || r.tipo === "invariante") {
        achados.push({
          assinatura: sig, tipo: r.tipo, mensagem: r.mensagem,
          exemplo: mutada, exemploMinimizado: minimizar(mutada, sig),
          mutacao, iteracao: i,
        });
      }
    }
  }
  achados.sort((a, b) => a.iteracao - b.iteracao);
  return { seed, iteracoes, resultados, porMutacao, achados, corpus, coberturaAssinaturas: vistas.size };
}
