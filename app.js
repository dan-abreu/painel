// Moldura que abre o painel como aplicativo no celular. Aqui não há dado nem segredo:
// o código vem no link, depois do "#" (o navegador não manda essa parte pra servidor nenhum), e fica só no aparelho.
const $ = (id) => document.getElementById(id);
const CHAVE = "painel";
const FORMATO = /^([a-z0-9]{20})\.([A-Za-z0-9_-]{20,64})$/; // <projeto>.<segredo>

const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// ---------- o código
let codigo = location.hash.slice(1);
if (FORMATO.test(codigo)) {
  localStorage.setItem(CHAVE, codigo);
  // iPhone: o aplicativo instalado não enxerga o que o Safari guardou, então o código fica no endereço.
  if (!iphone) history.replaceState(null, "", location.pathname);
} else {
  codigo = localStorage.getItem(CHAVE) || "";
}
// iPhone: sem o manifesto, o ícone guarda o endereço inteiro (com o código).
if (iphone) $("manifesto").remove();
// Link novo tocado com o aplicativo aberto: muda só o "#", e a página não recarrega sozinha.
addEventListener("hashchange", () => location.reload());

// ---------- o painel na moldura
let quadro = null, aberto = false, prazo = 0;
const ABRIR = 20000, PARADO = 65000;

function espera(titulo, detalhe) {
  $("titulo").textContent = titulo;
  $("detalhe").textContent = detalhe;
  $("espera").hidden = false;
}
function abrir() {
  const [, projeto, segredo] = codigo.match(FORMATO);
  quadro?.remove(); // moldura nova a cada vez: o botão Voltar do celular não passa pelas tentativas
  quadro = document.createElement("iframe");
  quadro.title = "Painel";
  quadro.referrerPolicy = "no-referrer";
  quadro.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
  quadro.src = `https://${projeto}.supabase.co/functions/v1/gastos/p/${segredo}`;
  $("palco").append(quadro);
  aberto = false;
  prazo = Date.now() + ABRIR;
}
// O painel avisa que está vivo ao abrir e a cada 20 s. Sem aviso (o notebook reiniciou), abre de novo pelo link fixo.
addEventListener("message", (e) => {
  if (e.source !== quadro?.contentWindow || e.data !== "minhasfinancas:ok") return;
  aberto = true;
  prazo = Date.now() + PARADO;
  $("espera").hidden = true;
});
function conferir() {
  if (document.hidden || Date.now() < prazo) return;
  espera(
    navigator.onLine ? "Procurando o notebook…" : "Sem internet no celular",
    navigator.onLine
      ? "Ele parece desligado ou sem internet. Continuo tentando sozinho. Se não voltar, escreva no grupo: @minhasfinancas aplicativo"
      : "Assim que a internet voltar, o painel abre sozinho.",
  );
  abrir();
}

if (FORMATO.test(codigo)) {
  abrir();
  setInterval(conferir, 2000);
  // Voltou pro aplicativo: o painel tem 20 s pra dar sinal.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && aberto) prazo = Date.now() + ABRIR;
  });
} else {
  espera("Falta o código", "Abra pelo link que o bot manda no grupo. É só escrever lá: @minhasfinancas aplicativo");
}

// ---------- como instalar (só no navegador; no aplicativo já instalado não aparece)
let convite = null;
function ensinar(texto, comBotao) {
  if (instalado || !FORMATO.test(codigo)) return;
  $("como").textContent = texto;
  $("botao").hidden = !comBotao;
  $("instalar").hidden = false;
}
if (iphone) {
  ensinar("Pra virar aplicativo: toque em Compartilhar e depois em Adicionar à Tela de Início.", false);
} else {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    convite = e;
    ensinar("Deixe o painel na tela, como um aplicativo.", true);
  });
  setTimeout(() => {
    if (!convite) ensinar("Pra virar aplicativo: no menu ⋮ do navegador, toque em Adicionar à tela inicial.", false);
  }, 4000);
}
$("botao").onclick = () => convite?.prompt();
$("fechar").onclick = () => ($("instalar").hidden = true);
addEventListener("appinstalled", () => ($("instalar").hidden = true));
