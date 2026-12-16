import { createServer, type Server } from "node:http";
import { fuzz } from "./fuzzer.ts";
import { relatorioDemo } from "./demo.ts";
import { paginaHTML } from "./pagina.ts";

export const PORTA = 7330;

function json(res: import("node:http").ServerResponse, valor: unknown): void {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(valor, null, 2));
}

export function criarServidor(): Server {
  return createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(paginaHTML());
    } else if (url.pathname === "/api/health") {
      json(res, { ok: true, agente: "ara733", versao: "1.0.0", porta: PORTA });
    } else if (url.pathname === "/api/demo") {
      json(res, relatorioDemo());
    } else if (url.pathname === "/api/fuzz" && req.method === "POST") {
      let corpo = "";
      req.on("data", (c) => { corpo += c; if (corpo.length > 2_000_000) req.destroy(); });
      req.on("end", () => {
        try {
          const dados = JSON.parse(corpo || "{}") as { seed?: number; iteracoes?: number; sementes?: string[] };
          json(res, fuzz({ seed: dados.seed, iteracoes: dados.iteracoes, sementes: dados.sementes }));
        } catch {
          res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
          res.end('JSON inválido: {"seed":733,"iteracoes":2000}');
        }
      });
    } else {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("não encontrado");
    }
  });
}

export function servir(): void {
  criarServidor().listen(PORTA, "127.0.0.1", () =>
    console.log(`ARA 733 Fuzzer em http://127.0.0.1:${PORTA} (só localhost)`));
}
