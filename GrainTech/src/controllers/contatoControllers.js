// Contato do site institucional: cria um "lead" (possível cliente) no Jira.
// Usa as mesmas credenciais do helpdesk (.env). Rota: POST /contato
async function criarContato(req, res) {
  const data = req.body;
  const nomeLead = data.nomeLead;
  const emailLead = data.emailLead;
  const empresa = data.empresa;
  const qtdSilos = data.qtdSilos || "Não informado";
  const mensagem = data.mensagem || "Sem mensagem.";

  if (nomeLead == undefined || emailLead == undefined || empresa == undefined) {
    return res.status(400).send("Campos obrigatórios undefined.");
  }

  if (nomeLead.trim().length < 3) {
    return res.status(400).send("O nome precisa ter pelo menos 3 caracteres.");
  }

  if (nomeLead.trim().length > 100) {
    return res.status(400).send("O nome pode ter no máximo 100 caracteres.");
  }

  if (!emailLead.includes("@") || !emailLead.includes(".")) {
    return res.status(400).send("Email inválido.");
  }

  if (empresa.trim().length < 2 || empresa.trim().length > 100) {
    return res
      .status(400)
      .send("O nome da empresa precisa ter entre 2 e 100 caracteres.");
  }

  const projectKeyJira = process.env.JIRA_PROJECT_KEY;
  // Aceita o JIRA_HOST com ou sem "https://" e "/" no fim (igual ao helpdeskController)
  const dominio = String(process.env.JIRA_HOST || "")
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  const emailJira = process.env.JIRA_EMAIL;
  const tokenJira = process.env.JIRA_API_TOKEN;
  const issuetypeId = process.env.JIRA_DEFAULT_ISSUE_TYPE_ID_LEAD;

  // Se o id do tipo não estiver no .env, usa o nome "Tarefa"
  const issuetype = issuetypeId ? { id: String(issuetypeId) } : { name: "Tarefa" };

  // https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/#api-rest-api-3-issue-post
  const bodyData = {
    fields: {
      project: {
        key: projectKeyJira,
      },
      issuetype: issuetype,
      summary: `Novo Lead: ${nomeLead} - ${empresa}`,
      labels: ["lead", "site"],
      description: {
        type: "doc",
        version: 1,
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: `Nome: ${nomeLead}\nE-mail: ${emailLead}\nEmpresa: ${empresa}\nQuantidade de silos: ${qtdSilos}\n\nMensagem:\n${mensagem}`,
              },
            ],
          },
        ],
      },
    },
  };

  try {
    const response = await fetch(`https://${dominio}/rest/api/3/issue`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${emailJira}:${tokenJira}`).toString(
          "base64",
        )}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyData),
    });

    const texto = await response.text();
    console.log(`Response: ${response.status} ${response.statusText}`);
    console.log(texto);

    // Só responde sucesso se o Jira criou o card de verdade
    if (!response.ok) {
      return res.status(response.status).send("O Jira recusou o contato: " + texto);
    }

    return res.status(201).send("Entrou em contato com sucesso!");
  } catch (err) {
    console.error(err);
    return res.status(500).send("Não foi possível falar com o Jira.");
  }
}

module.exports = {
  criarContato,
};
