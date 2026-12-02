// Mostra um aviso no canto da tela e some sozinho depois de alguns segundos.
// tipo: "sucesso" (verde) ou "alerta" (vermelho)
const TEMPO_NOTIFICACAO = 5000;

export function exibirNotificacao(tipo, mensagem) {
  let caixa = document.getElementById("caixa-notificacao");

  if (!caixa) {
    caixa = document.createElement("div");
    caixa.id = "caixa-notificacao";
    document.body.append(caixa);
  }

  const notificacao = document.createElement("div");
  notificacao.className = "notificacao notificacao-" + tipo;
  notificacao.textContent = mensagem;

  caixa.append(notificacao);

  setTimeout(() => {
    notificacao.remove();
  }, TEMPO_NOTIFICACAO);
}
