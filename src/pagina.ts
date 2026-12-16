import { relatorioDemo } from "./demo.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Mesa de pinball caótica: vidro inclinado, bumpers acesos por tipo de
// resultado, placar de LEDs, flippers na base e bolas = entradas mutadas.
export function paginaHTML(): string {
  const r = relatorioDemo();
  const bumpers: [string, string, number, number][] = [
    ["ok", "#37d67a", 18, 22], ["erro-tratado", "#ffd23f", 50, 14],
    ["crash", "#ff3b6b", 82, 22], ["invariante", "#ff8c42", 50, 42],
  ];
  const max = Math.max(...bumpers.map(([t]) => r.resultados[t]), 1);
  const bumperHtml = bumpers.map(([tipo, cor, x, y]) => {
    const tam = 74 + Math.round((r.resultados[tipo] / max) * 46);
    return `<div class="bumper" style="left:${x}%;top:${y}%;width:${tam}px;height:${tam}px;border-color:${cor};box-shadow:0 0 22px ${cor}66,inset 0 0 18px ${cor}55">
<span class="b-nome" style="color:${cor}">${tipo}</span><b class="b-num" id="num-${tipo}">${r.resultados[tipo]}</b></div>`;
  }).join("");
  const achados = r.achados.map((a) =>
    `<li><span class="tilt">${a.tipo.toUpperCase()}</span> ${esc(a.mensagem)} <small>via ${esc(a.mutacao)} · iteração ${a.iteracao}</small><br><code>${esc(JSON.stringify(a.exemploMinimizado))}</code></li>`).join("");
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ARA 733 — Fuzzer</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#120826;color:#ffeef7;font-family:'Trebuchet MS',Verdana,sans-serif}
.maquina{max-width:980px;margin:0 auto;padding:22px 16px 40px}
.cabecote{background:#1b1030;border:4px solid #ff3b6b;border-radius:18px 18px 6px 6px;padding:16px 22px;text-align:center;box-shadow:0 0 30px #ff3b6b44}
h1{margin:0;font-size:34px;letter-spacing:2px;text-transform:uppercase}.sub{color:#c9a8d8;margin:6px 0 0}
.placar{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.led{background:#0a0518;border:2px inset #4a2a6b;border-radius:8px;padding:6px 16px;font-family:'Courier New',monospace}
.led b{display:block;font-size:24px;color:#ffd23f;text-shadow:0 0 8px #ffd23f}
.mesa{position:relative;height:480px;margin-top:14px;border:6px solid #3a1c5e;border-radius:10px 10px 60px 60px;
background:radial-gradient(circle at 50% 30%,#2a1a47,#170c2e 75%);overflow:hidden;transform:perspective(900px) rotateX(4deg)}
.trilho{position:absolute;right:14px;top:0;bottom:70px;width:34px;border-left:3px dashed #c9a8d866}
.bumper{position:absolute;transform:translate(-50%,-50%);border-radius:50%;border:5px solid;background:#1b1030;
display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.b-nome{font-size:12px;font-weight:bold;text-transform:uppercase}.b-num{font-size:24px;font-family:'Courier New',monospace}
.bola{position:absolute;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9aa7b8 70%);
box-shadow:0 3px 8px #000a;transition:left .9s ease,top .9s ease}
.flipper{position:absolute;bottom:34px;width:110px;height:20px;background:#ffd23f;border-radius:12px}
.flipper.esq{left:24%;transform:rotate(24deg);transform-origin:left center}
.flipper.dir{right:24%;transform:rotate(-24deg);transform-origin:right center}
.dreno{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);color:#c9a8d8;font-family:'Courier New',monospace;font-size:13px}
.painel{background:#1b1030;border:2px solid #3a1c5e;border-radius:12px;padding:18px 22px;margin:18px 0}
label{display:inline-block;margin-right:16px}input{background:#0a0518;color:#ffeef7;border:2px solid #4a2a6b;border-radius:8px;padding:8px;width:110px;font-family:'Courier New',monospace}
button{background:#ff3b6b;color:#fff;border:0;border-bottom:5px solid #a1123c;padding:12px 26px;font-size:16px;font-weight:bold;border-radius:30px;cursor:pointer;text-transform:uppercase}
button:active{transform:translateY(3px);border-bottom-width:2px}
ul{line-height:1.8;padding-left:18px}.tilt{background:#ff3b6b;color:#fff;font-weight:bold;padding:1px 8px;border-radius:4px;font-size:12px;transform:rotate(-2deg);display:inline-block}
code{color:#ffd23f;word-break:break-all}footer{text-align:center;color:#c9a8d8;font-size:13px}
</style></head><body><div class="maquina">
<div class="cabecote"><h1>ARA 733 · Fuzzer</h1>
<p class="sub">Entradas caóticas para encontrar crashes antes dos usuários — cada bola é uma mutação, cada bumper um destino.</p>
<div class="placar">
<div class="led">BOLAS<b id="led-bolas">${r.iteracoes}</b></div>
<div class="led">SEED<b id="led-seed">${r.seed}</b></div>
<div class="led">ACHADOS<b id="led-achados">${r.achados.length}</b></div>
<div class="led">CORPUS<b id="led-corpus">${r.corpus.length}</b></div>
</div></div>
<div class="mesa" id="mesa"><div class="trilho"></div>${bumperHtml}
<div class="bola" id="bola" style="left:88%;top:8%"></div>
<div class="flipper esq"></div><div class="flipper dir"></div>
<div class="dreno">— dreno: erro tratado, bola perdida sem dano —</div></div>
<section class="painel"><h2>Lançar outra campanha</h2>
<p><label>Seed <input id="seed" type="number" value="${r.seed}"></label>
<label>Bolas (iterações) <input id="iteracoes" type="number" value="${r.iteracoes}" min="1" max="200000"></label>
<button id="btn">Puxar o êmbolo</button></p>
<p id="resumo">Campanha da demo: ${r.resultados.crash} crashes e ${r.resultados.invariante} invariantes violadas em ${r.iteracoes} bolas — mesma seed, mesma partida.</p>
<h3>TILT — achados minimizados</h3><ul id="achados">${achados || "<li>nenhum achado</li>"}</ul></section>
<footer>ARA 733 · porta 7330 · só 127.0.0.1, nenhum dado sai da máquina</footer></div>
<script>
const alvos={ok:[18,22],'erro-tratado':[50,14],crash:[82,22],invariante:[50,42]};
document.getElementById('btn').onclick=async()=>{
 const bola=document.getElementById('bola');
 const r=await fetch('/api/fuzz',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({seed:Number(document.getElementById('seed').value),
   iteracoes:Number(document.getElementById('iteracoes').value)})});
 const d=await r.json();
 for(const t of Object.keys(alvos))document.getElementById('num-'+t).textContent=d.resultados[t];
 document.getElementById('led-bolas').textContent=d.iteracoes;
 document.getElementById('led-seed').textContent=d.seed;
 document.getElementById('led-achados').textContent=d.achados.length;
 document.getElementById('led-corpus').textContent=d.corpus.length;
 const pior=d.resultados.crash>0?'crash':(d.resultados.invariante>0?'invariante':'ok');
 bola.style.left=alvos[pior][0]+'%';bola.style.top=alvos[pior][1]+'%';
 document.getElementById('resumo').textContent=d.iteracoes+' bolas · ok '+d.resultados.ok+
  ' · erro tratado '+d.resultados['erro-tratado']+' · crash '+d.resultados.crash+
  ' · invariante '+d.resultados.invariante;
 document.getElementById('achados').innerHTML=d.achados.length?d.achados.map(a=>
  '<li>'+a.tipo.toUpperCase()+' '+a.mensagem+' <code>'+JSON.stringify(a.exemploMinimizado)+'</code></li>').join('')
  :'<li>nenhum achado</li>';
};
</script></body></html>`;
}
