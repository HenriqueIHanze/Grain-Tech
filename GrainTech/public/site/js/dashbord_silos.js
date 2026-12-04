let LIMITE_CRITICO = 90;
let LIMITE_IDEAL = 72;
let SILOS_POR_PAGINA = 6;

// Formatador de toneladas (ex: 1.450)
formatadorNumero = new Intl.NumberFormat("pt-BR");

// Cores de cada grão (mesmas da DashBoard)
let coresGrao = {
  Soja: '#D9A02B',
  Milho: '#3A7CA5',
  Arroz: '#6B8F71'
};

// Altere aqui o valor em ms se quiser que a tela atualize mais rápido ou mais devagar
let INTERVALO_ATUALIZACAO = 2000;

let ultima_leitura = "";
let data_hoje = new Date().toLocaleDateString("pt-BR");

// Silos da empresa logada. Vêm do banco (rota /silos/:idEmpresa).
// Só o silo com sensor fica "Ativo"; os outros ficam em manutenção no banco.
let silos = [];

// Empresa do usuário logado (gravada no login.html)
let idEmpresa = sessionStorage.ID_EMPRESA;

let abaAtual = "Todos";
let paginaAtual = 0;
let siloSelecionado = -1;


// ===== Busca os silos no banco =====
// Transforma o que vem da view vw_silos_empresa no mesmo formato de objeto que a tela já usava
function obterSilos() {
  return fetch(`/silos/${idEmpresa}`, { cache: 'no-store' }).then(function (resposta) {
    if (resposta.status == 200) {
      return resposta.json();
    }
    return [];
  }).then(function (resultado) {
    // Guarda a lista anterior para manter o valor dos silos que não estão ativos
    let silos_anteriores = silos;
    silos = [];
    let maior_data = "";

    for (let i = 0; i < resultado.length; i++) {
      let registro = resultado[i];
      let inoperante = registro.status != "Ativo";
      let armazenado = Number(registro.armazenado_ton);

      // Silo não ativo: não acompanha o sensor, fica com o valor que já estava na tela
      if (inoperante) {
        for (let j = 0; j < silos_anteriores.length; j++) {
          if (silos_anteriores[j].id == registro.id_silo && silos_anteriores[j].inoperante) {
            armazenado = silos_anteriores[j].armazenado;
          }
        }
      }

      silos.push({
        id: registro.id_silo,
        nome: registro.nome_silo,
        grao: registro.nome_grao,
        capacidade: Number(registro.capacidade_max_ton),
        armazenado: armazenado,
        inoperante: inoperante,
        motivo: registro.motivo_inoperante || ""
      });

      // A "Última leitura" do cabeçalho é a leitura mais recente entre os silos ativos
      if (inoperante == false && registro.data_leitura != null && registro.data_leitura > maior_data) {
        maior_data = registro.data_leitura;
        ultima_leitura = registro.ultima_leitura;
      }
    }

    if (maior_data == "") {
      ultima_leitura = "sem leituras";
    }
  }).catch(function (erro) {
    console.error(`Erro na obtenção dos silos: ${erro.message}`);
  });
}


// ===== Menu lateral: lista "Por silo" =====
function mostrarMenuSilos() {
  let itens = "";

  for (let i = 0; i < silos.length; i++) {
    let alerta = "";
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (porcentagem >= LIMITE_CRITICO && silos[i].inoperante == false) {
      alerta = `<span class="menu-alerta"></span>`;
    }

    itens += `
      <a class="item-silo" href="#" onclick="selecionarSiloMenu('${silos[i].nome}')">
        <span class="bolinha" style="background-color: ${coresGrao[silos[i].grao]};"></span>
        ${silos[i].nome} · ${silos[i].grao} ${alerta}
      </a>`;
  }

  listaSilosMenu.innerHTML = itens;
}

// Clicar num silo do menu mostra só ele
function selecionarSiloMenu(nome) {
  buscaSilo.value = nome;
  abaAtual = "Todos";
  buscarSilo();
}


function mostrarCabecalho() {
  let online = 0;

  for (let i = 0; i < silos.length; i++) {
    if (silos[i].inoperante == false) {
      online++;
    }
  }

  badgeOnline.innerHTML = online + " / " + silos.length + " silos online";
  ultimaLeitura.innerHTML = ultima_leitura;
  dataHoje.innerHTML = data_hoje;
}

function atualizarAba(grao) {
  let quantidade = 0;
  let total = 0;
  let temCritico = false;

  for (let i = 0; i < silos.length; i++) {
    if (grao == "Todos" || silos[i].grao == grao) {
      quantidade++;
      total += silos[i].armazenado;

      let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;
      if (porcentagem >= LIMITE_CRITICO && silos[i].inoperante == false) {
        temCritico = true;
      }
    }
  }

  document.getElementById("texto" + grao).innerHTML =
    grao + " (" + quantidade + " silos) · " + formatadorNumero.format(total) + " t";

  if (temCritico) {
    document.getElementById("alerta" + grao).style.display = "block";
  } else {
    document.getElementById("alerta" + grao).style.display = "none";
  }

  // Destaca a aba escolhida
  if (grao == abaAtual) {
    document.getElementById("aba" + grao).classList.add("ativa");
  } else {
    document.getElementById("aba" + grao).classList.remove("ativa");
  }
}

// Silos da aba escolhida que batem com a busca
function filtrarSilos() {
  let busca = buscaSilo.value.toLowerCase();
  let lista = [];

  for (let i = 0; i < silos.length; i++) {
    let silo = silos[i];
    let nomeCompleto = (silo.nome + " " + silo.grao).toLowerCase();

    if ((abaAtual == "Todos" || silo.grao == abaAtual) && nomeCompleto.indexOf(busca) != -1) {
      lista.push(i);
    }
  }

  return lista;
}

// Desenha os cards dos silos
function mostrarCards() {
  let lista = filtrarSilos();
  let total_paginas = Math.ceil(lista.length / SILOS_POR_PAGINA);

  if (total_paginas == 0) total_paginas = 1;
  if (paginaAtual >= total_paginas) paginaAtual = total_paginas - 1;

  let inicio = paginaAtual * SILOS_POR_PAGINA;
  let silos_exibir = "";

  for (let j = inicio; j < lista.length && j < inicio + SILOS_POR_PAGINA; j++) {
    let posicao = lista[j];
    let silo = silos[posicao];
    let porcentagem = (silo.armazenado / silo.capacidade) * 100;

    let classe = "";
    let status = "";
    let cor = "";
    let faixa = "";
    let alerta_tubo = "";
    let dica = "";

    if (silo.inoperante) {
      classe = "inoperante";
      status = "Inoperante · " + silo.motivo;
      cor = "#8A8F8A";
      faixa = "INOPERANTE";
      alerta_tubo = `<span class="mini-alerta">!</span>`;
      dica = `<span class="dica-motivo">Silo inoperante<br>Motivo: ${silo.motivo}</span>`;
    } else if (porcentagem >= LIMITE_CRITICO) {
      classe = "critico";
      status = "Ocupação crítica";
      cor = "#B83A2E";
      faixa = "SILO CRÍTICO";
    } else if (porcentagem >= LIMITE_IDEAL) {
      classe = "ideal";
      status = "Ideal para venda";
      cor = "#D9A02B";
    } else {
      classe = "operacional";
      status = "Operacional";
      cor = "#6B8F71";
    }

    silos_exibir += `
      <div class="card-silo ${classe}">
        <div class="card-faixa">
          <span>${faixa}</span>
          <button class="card-menu" onclick="abrirPopup(${posicao})" title="Opções do silo">···</button>
        </div>
        <div class="card-corpo">
          <div class="mini-silo">
            <div class="mini-telhado"></div>
            <div class="mini-tubo">
              ${alerta_tubo}
              <div class="mini-nivel" style="height: ${porcentagem}%; background-color: ${cor};"></div>
            </div>
          </div>
          <div class="card-info">
            <h4><span class="bolinha" style="background-color: ${coresGrao[silo.grao]};"></span> ${silo.nome} · ${silo.grao}</h4>
            <p class="card-status">${status}${dica}</p>
            <strong class="card-pct">${porcentagem.toFixed(0)}%</strong>
            <p class="card-ton">${formatadorNumero.format(silo.armazenado)} t de ${formatadorNumero.format(silo.capacidade)} t</p>
          </div>
        </div>
      </div>`;
  }

  if (lista.length == 0) {
    silos_exibir = `<p class="sem-resultado">Nenhum silo encontrado.</p>`;
  }

  gradeCards.innerHTML = silos_exibir;

  // Paginação
  let bolinhas = "";
  for (let p = 0; p < total_paginas; p++) {
    if (p == paginaAtual) {
      bolinhas += `<span class="ponto ativo"></span>`;
    } else {
      bolinhas += `<span class="ponto"></span>`;
    }
  }

  bolinhasPagina.innerHTML = bolinhas;
  textoPagina.innerHTML = "Página " + (paginaAtual + 1) + " de " + total_paginas;
  paginaAnterior.disabled = paginaAtual == 0;
  paginaProxima.disabled = paginaAtual >= total_paginas - 1;
}

// Chamada quando clica numa aba
function trocarAba(grao) {
  abaAtual = grao;
  paginaAtual = 0;
  atualizarTela();
}

// Chamada quando digita na busca
function buscarSilo() {
  paginaAtual = 0;
  atualizarTela();
}

// Chamada pelas setas (-1 volta, 1 avança)
function trocarPagina(direcao) {
  paginaAtual += direcao;
  if (paginaAtual < 0) paginaAtual = 0;
  mostrarCards();
}


// ===== Popup: tornar silo inoperante / reativar =====
function abrirPopup(posicao) {
  siloSelecionado = posicao;
  let silo = silos[posicao];

  motivoInoperante.value = "";
  motivoInoperante.classList.remove("erro");

  if (silo.inoperante) {
    popupTitulo.innerHTML = "Reativar o " + silo.nome + " · " + silo.grao + "?";
    motivoInoperante.style.display = "none";
    botaoConfirmar.innerHTML = "Confirmar Reativação";
  } else {
    popupTitulo.innerHTML = "Tornar " + silo.nome + " Inoperante? Confirme o motivo:";
    motivoInoperante.style.display = "block";
    botaoConfirmar.innerHTML = "Confirmar Inoperação";
  }

  popupInoperante.classList.add("aberto");
}

function fecharPopup() {
  popupInoperante.classList.remove("aberto");
  siloSelecionado = -1;
}

// Grava no banco (rota PUT /silos/status/:idSilo) e redesenha a tela
function confirmarInoperante() {
  let silo = silos[siloSelecionado];
  let status = "";
  let motivo = "";

  if (silo.inoperante) {
    status = "Ativo";
  } else {
    motivo = motivoInoperante.value.trim();

    if (motivo == "") {
      motivoInoperante.classList.add("erro");
      return;
    }

    status = "Manutencao";
  }

  fetch(`/silos/status/${silo.id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      statusServer: status,
      motivoServer: motivo
    })
  }).then(function (resposta) {
    if (resposta.ok) {
      fecharPopup();
      recarregarSilos();
    } else {
      resposta.text().then(texto => alert("Erro ao alterar o silo: " + texto));
    }
  }).catch(function (erro) {
    console.log(erro);
    alert("Não foi possível conectar com o servidor");
  });
}


function atualizarTela() {
  atualizarAba("Todos");
  atualizarAba("Soja");
  atualizarAba("Milho");
  atualizarAba("Arroz");
  mostrarCards();
}

// Busca os silos no banco e redesenha tudo
function recarregarSilos() {
  return obterSilos().then(function () {
    mostrarCabecalho();
    mostrarMenuSilos();
    atualizarTela();
  });
}

// A cada INTERVALO_ATUALIZACAO a % dos cards acompanha as capturas do sensor.
// Enquanto o popup estiver aberto, espera para não trocar o silo selecionado.
function atualizacaoAutomatica() {
  if (siloSelecionado == -1) {
    recarregarSilos().then(function () {
      setTimeout(atualizacaoAutomatica, INTERVALO_ATUALIZACAO);
    });
  } else {
    setTimeout(atualizacaoAutomatica, INTERVALO_ATUALIZACAO);
  }
}

atualizacaoAutomatica();
