# ARA 733 — Fuzzer

![demo](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="logo ARA 733">

**Entradas caóticas para encontrar crashes antes dos usuários — cada bola é uma mutação, cada bumper um destino.**

O ARA 733 é um fuzzer local e determinístico (TypeScript, só stdlib do Node, zero dependências): a partir de sementes válidas, ele lança milhares de entradas mutadas — **bitflip, inserção, truncamento, repetição, token extremo e deleção** — contra um parser de pedidos embutido (`PEDIDO;item;quantidade;precoCentavos`), classifica cada resultado em **ok**, **erro tratado**, **crash** ou **invariante violada**, guarda no **corpus** os casos que abrem caminho novo (assinatura inédita) e **minimiza** cada achado até o menor exemplo que ainda reproduz a falha. Mesma seed, mesma campanha, byte a byte — o crash que você viu, você revê.

![print da máquina de pinball](assets/print.png)

## Exemplo real (demo)

`./bin/ara733 demo` roda a campanha de `exemplo/config.json` (seed 733, 2000 execuções) e escancara as falhas latentes do parser embutido:

```text
Campanha: seed 733 · 2000 execuções contra o parser de pedidos embutido
Resultados: ok 307 · erro tratado 1204 · crash 374 · invariante violada 115
Mutações: bitflip 338 · insercao 329 · truncamento 343 · repeticao 345 · token-extremo 319 · delecao 326
Corpus de casos interessantes: 10 entradas · 8 assinaturas distintas
Achados (4 assinaturas novas de falha):
  [crash] TypeError: Cannot read properties of undefined (reading 'trim') — via delecao na iteração 1
    exemplo: "PEDIDO;2;1500"
    minimizado: "PEDIDO;"
  [invariante] total não finito (Infinity/NaN) — via token-extremo na iteração 459
    minimizado: "PEDIDO;a;;1e309"
  [invariante] quantidade fracionária aceita — via token-extremo na iteração 1293
    minimizado: "PEDIDO;o;.5;"
  [invariante] valor negativo aceito — via token-extremo na iteração 1737
    minimizado: "PEDIDO;a;;-9"
```

Ou seja: campo faltando derruba o parser com `TypeError` em vez de erro tratado, e valores negativos, fracionários e astronômicos passam sem validação de faixa. É exatamente o tipo de coisa que um fuzzer acha em segundos — antes do usuário.

![gráfico do placar da campanha](assets/grafico.svg)

## Como rodar (CLI)

Requer Node 22+ (type stripping nativo; zero dependências, sem build).

```bash
./bin/ara733 demo                                   # campanha determinística (seed 733)
./bin/ara733 fuzz exemplo/config.json               # campanha da config (seed/iteracoes/sementes)
./bin/ara733 fuzz --seed 42 --iteracoes 5000        # outra partida, reproduzível
./bin/ara733 grafico > assets/grafico.svg           # gráfico determinístico
./bin/ara733 serve                                  # interface web local
./bin/ara733 --version
```

A config JSON aceita `seed`, `iteracoes` (1–200000) e `sementes` (entradas válidas de partida).

## Interface web

`./bin/ara733 serve` abre a **máquina de pinball caótica** em <http://127.0.0.1:7330>: mesa inclinada com bumpers acesos por tipo de resultado (tamanho = contagem), placar de LEDs (bolas, seed, achados, corpus), flippers e dreno. Puxe o êmbolo com outra seed e a bola voa para o bumper do pior resultado; os achados minimizados aparecem no painel TILT.

API JSON (só localhost):

- `GET /api/health` → `{"ok":true,"agente":"ara733","versao":"1.0.0","porta":7330}`
- `GET /api/demo` → relatório completo da campanha da demo
- `POST /api/fuzz` com `{"seed":733,"iteracoes":2000,"sementes":["PEDIDO;cafe;2;1500"]}` → relatório da campanha

## Testes

```bash
make test    # node --test tests/*.test.ts (núcleo, mutações, minimização, servidor)
make check   # testes + gráfico byte a byte + demo
```

## Privacidade

Tudo roda localmente: sem rede externa, sem CDN, sem telemetria e sem pacotes de terceiros. O servidor escuta só em `127.0.0.1:7330` e nenhuma entrada fuzzada sai da sua máquina.

## Licença

MIT © 2026 allyxzs. Família ARA 7xx — Engenharia & Qualidade.
