// Envia o chamado para a nossa API (rota POST /helpdesk), que cria o ticket no Jira.
// O token do Jira fica só no servidor (.env), nunca no navegador.
export async function createChamado(email, titulo, descricao) {
  const resposta = await fetch("/helpdesk", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: email,
      summary: titulo,
      description: descricao,
    }),
  });

  const json = await resposta.json().catch(() => ({}));
  console.log("Resposta do /helpdesk:", json);

  if (resposta.ok) {
    return json; // { success, message, ticket }
  }

  return null;
}
