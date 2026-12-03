import { createChamado } from "../services/helpDesk/fetch.js";
import { exibirNotificacao } from "../notificacao/notificacao.js";

const modalSuporte = document.getElementById("modal-suporte");

const modal = `
    <aside class="modal modal-formulario">
      <div class="modal-cabecalho">
        <div class="modal-cabecalho-info">
          <h1 class="modal-titulo">Teve um problema?</h1>
          <p class="modal-subtitulo">Entre em contato conosco.</p>
        </div>
        <button onclick="closeModalSuporte()" type="button" class="modal-fechar">
          ✕
        </button>
      </div>
      <div class="modal-corpo">
        <div class="suporte-campo-grupo">
          <label class="suporte-campo-rotulo" for="iptEmail">Seu email *</label>
          <input
            class="suporte-campo-input"
            type="email"
            id="iptEmail"
            name="iptEmail"
            placeholder="Ex: graintech@suporte.com"
            required
          />
          <p class="suporte-erro" id="erroEmail"></p>
        </div>

        <div class="suporte-campo-grupo">
          <label class="suporte-campo-rotulo" for="iptTitulo">Título *</label>
          <input
            class="suporte-campo-input"
            type="text"
            id="iptTitulo"
            name="iptTitulo"
            placeholder="Ex: Os dados da Dashboard não carregam."
            required
          />
          <p class="suporte-erro" id="erroTitulo"></p>
        </div>

        <div class="suporte-campo-grupo">
          <label class="suporte-campo-rotulo" for="iptDescricao"
            >Descrição *</label
          >
          <textarea
            class="suporte-campo-texto-area"
            id="iptDescricao"
            name="iptDescricao"
            rows="4"
            placeholder="Descreva o problema que você está enfrentando..."
            required
          ></textarea>
          <p class="suporte-erro" id="erroDescricao"></p>
        </div>
        <button onclick="criarChamado()" type="button" class="suporte-botao-enviar">Enviar chamado</button>
        <p class="suporte-reserva">Se não conseguir enviar, escreva para
          <a href="mailto:contato@graintech.agr.br">contato@graintech.agr.br</a></p>
      </div>
      </aside>
`;

window.openModalSuporte = () => {
  modalSuporte.innerHTML = modal;
  const iptEmail = document.getElementById("iptEmail");

  if (iptEmail) {
    iptEmail.value = sessionStorage.getItem("EMAIL_USUARIO") || "";
  }
};

window.closeModalSuporte = () => {
  modalSuporte.innerHTML = "";
};

document.addEventListener("DOMContentLoaded", () => {
  document.body.append(modalSuporte);
});

function exibirErroCampo(inputElement, erroElement, mensagem) {
  erroElement.textContent = mensagem;
  inputElement.classList.toggle("invalido", mensagem !== "");
  inputElement.setAttribute("aria-invalid", mensagem !== "" ? "true" : "false");
}

function validarCamposChamado(iptEmail, iptTitulo, iptDescricao) {
  const email = iptEmail.value.trim();
  const titulo = iptTitulo.value.trim();
  const descricao = iptDescricao.value.trim();

  const erroEmail = document.getElementById("erroEmail");
  const erroTitulo = document.getElementById("erroTitulo");
  const erroDescricao = document.getElementById("erroDescricao");

  let msgEmail = "";
  if (email === "") {
    msgEmail = "Digite seu e-mail.";
  } else if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    msgEmail = "Digite um e-mail válido.";
  }
  exibirErroCampo(iptEmail, erroEmail, msgEmail);

  const msgTitulo = titulo === "" ? "Digite o título do chamado." : "";
  exibirErroCampo(iptTitulo, erroTitulo, msgTitulo);

  const msgDescricao =
    descricao === "" ? "Descreva o problema enfrentado." : "";
  exibirErroCampo(iptDescricao, erroDescricao, msgDescricao);

  if (msgEmail !== "" || msgTitulo !== "" || msgDescricao !== "") {
    return null;
  }

  return { email, titulo, descricao };
}

async function criarChamado() {
  const iptEmail = document.getElementById("iptEmail");
  const iptTitulo = document.getElementById("iptTitulo");
  const iptDescricao = document.getElementById("iptDescricao");
  const dados = validarCamposChamado(iptEmail, iptTitulo, iptDescricao);
  if (!dados) {
    const primeiroInvalido = modalSuporte.querySelector(".invalido");
    if (primeiroInvalido) {
      primeiroInvalido.focus();
    }
    return;
  }

  const { email, titulo, descricao } = dados;

  try {
    const response = await createChamado(email, titulo, descricao);
    if (response) {
      window.closeModalSuporte();
      exibirNotificacao(
        "sucesso",
        "Chamado enviado com sucesso! Nossa equipe entrará em contato.",
      );
    } else {
      exibirNotificacao(
        "alerta",
        "Não foi possível enviar o chamado. Tente novamente ou escreva para contato@graintech.agr.br.",
      );
    }
  } catch (erro) {
    console.error(erro);
    exibirNotificacao(
      "alerta",
      "Não foi possível enviar o chamado. Tente novamente ou escreva para contato@graintech.agr.br.",
    );
  }
}

window.criarChamado = criarChamado;