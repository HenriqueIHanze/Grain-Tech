// Formatador para visualização pt-br
formatador = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Formatador de toneladas (ex: 1.450)
formatadorNumero = new Intl.NumberFormat("pt-BR");

// Limites usados em toda a dashboard
const LIMITE_CRITICO = 90;
const LIMITE_IDEAL = 72;

// Altere aqui o valor em ms se quiser que a dashboard atualize mais rápido ou mais devagar
const INTERVALO_ATUALIZACAO = 2000;

// Cores de cada grão
const coresGrao = {
  Soja: '#D9A02B',
  Milho: '#3A7CA5',
  Arroz: '#6B8F71'
};

// Silos da empresa logada. Vêm do banco (rota /silos/:idEmpresa)
let silos = [];

let ultima_leitura = "";

// Empresa do usuário logado (gravada no login.html)
let idEmpresa = sessionStorage.ID_EMPRESA;


// ===== Busca os silos no banco =====
// Transforma o que vem da view vw_silos_empresa no mesmo formato de objeto que a tela já usava
function obterSilos() {
  return fetch(`/silos/${idEmpresa}`, { cache: 'no-store' }).then(function (resposta) {
    if (resposta.status == 200) {
      return resposta.json();
    }
    return [];
  }).then(function (resultado) {
    silos = [];
    let maior_data = "";

    for (let i = 0; i < resultado.length; i++) {
      let registro = resultado[i];

      silos.push({
        id: registro.id_silo,
        nome: registro.nome_silo,
        grao: registro.nome_grao,
        capacidade: Number(registro.capacidade_max_ton),
        armazenado: Number(registro.armazenado_ton),
        inoperante: registro.status != "Ativo",
        motivo: registro.motivo_inoperante || "",
        hora: registro.hora_leitura || "-"
      });

      // A "Última leitura" do cabeçalho é a leitura mais recente entre os silos
      if (registro.data_leitura != null && registro.data_leitura > maior_data) {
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
      <a class="item-silo" href="dashbord_silos.html">
        <span class="bolinha" style="background-color: ${coresGrao[silos[i].grao]};"></span>
        ${silos[i].nome} · ${silos[i].grao} ${alerta}
      </a>`;
  }

  listaSilosMenu.innerHTML = itens;
}


// ===== Cabeçalho e KPIs =====
function mostrarKpis() {
  let online = 0;
  let criticos = 0;
  let comercializacao = 0;

  for (let i = 0; i < silos.length; i++) {
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (silos[i].inoperante == false) {
      online++;

      if (porcentagem >= LIMITE_CRITICO) {
        criticos++;
      }

      if (porcentagem >= LIMITE_IDEAL) {
        comercializacao++;
      }
    }
  }

  let parados = silos.length - online;

  badgeOnline.innerHTML = online + " / " + silos.length + " silos online";
  ultimaLeitura.innerHTML = ultima_leitura;

  // Condição operacional
  let condicao = "";
  let texto = "";
  let cor = "";

  if (criticos == 0) {
    condicao = "Favorável";
    texto = "Operação estável · Silos em condições adequadas para comercialização";
    cor = "#6B8F71";
  } else if (criticos <= online / 2) {
    condicao = "Atenção";
    texto = criticos + " silo(s) acima de " + LIMITE_CRITICO + "% · Verifique antes de novas entradas";
    cor = "#D9A02B";
  } else {
    condicao = "Crítica";
    texto = "A maioria dos silos está acima de " + LIMITE_CRITICO + "% · Ação imediata recomendada";
    cor = "#B83A2E";
  }

  condicaoOperacional.innerHTML = condicao;
  condicaoOperacional.style.color = cor;
  corCondicao.style.backgroundColor = cor;
  condicaoTexto.innerHTML = texto;

  // Evita divisão por zero quando a empresa ainda não tem silos
  let total_silos = silos.length;
  if (total_silos == 0) total_silos = 1;

  // Silos em operação
  silosOperacao.innerHTML = online + "/" + silos.length + " silos";
  silosOperacaoTexto.innerHTML = online + " ativos · " + parados + " não operando";
  barraOperacao.style.width = (online / total_silos) * 100 + "%";

  // Silos para comercialização
  silosComercializacao.innerHTML = comercializacao + " silos";
  silosComercializacaoTexto.innerHTML = "de " + silos.length + " silos cadastrados";
  barraComercializacao.style.width = (comercializacao / total_silos) * 100 + "%";
}


// ===== Grafico de linha: ocupação do silo com sensor (tempo real) =====
// O gráfico é construído com três funções (mesmo padrão do web-data-viz):
// 1. obterDadosGrafico -> Traz as últimas leituras do banco para montar o gráfico da primeira vez
// 2. plotarGrafico -> Monta o gráfico com os dados trazidos e exibe em tela
// 3. atualizarGrafico -> A cada 2 segundos busca a última leitura e move o gráfico
const ctx_evolucao = document.getElementById('Evolucao');
let proximaAtualizacao;

function obterDadosGrafico(silo) {

  siloGrafico.innerHTML = silo.nome + " · " + silo.grao;

  if (proximaAtualizacao != undefined) {
    clearTimeout(proximaAtualizacao);
  }

  fetch(`/medidas/ultimas/${silo.id}`, { cache: 'no-store' }).then(function (response) {
    if (response.status == 200) {
      response.json().then(function (resposta) {
        console.log(`Dados recebidos: ${JSON.stringify(resposta)}`);
        resposta.reverse();

        plotarGrafico(resposta, silo);
      });
    } else {
      console.error('Nenhum dado encontrado ou erro na API');
      plotarGrafico([], silo);
    }
  })
    .catch(function (error) {
      console.error(`Erro na obtenção dos dados p/ gráfico: ${error.message}`);
    });
}

function plotarGrafico(resposta, silo) {

  // Criando estrutura para plotar gráfico - labels
  let labels = [];
  let dados_silo = [];
  let limite_critico = [];
  let limite_ideal = [];

  // Inserindo valores recebidos em estrutura para plotar o gráfico
  for (let i = 0; i < resposta.length; i++) {
    let registro = resposta[i];
    labels.push(registro.momento_grafico);
    dados_silo.push(Number(registro.porcentagem));
    limite_critico.push(LIMITE_CRITICO);
    limite_ideal.push(LIMITE_IDEAL);
  }

  let dados = {
    labels: labels,
    datasets: [{
      label: silo.nome + ' · ' + silo.grao,
      data: dados_silo,
      borderWidth: 2,
      borderColor: coresGrao[silo.grao],
      backgroundColor: coresGrao[silo.grao],
      tension: 0.1
    }, {
      label: 'Limite recomendado',
      data: limite_critico,
      borderColor: '#B83A2E',
      borderWidth: 1.5,
      borderDash: [6, 6],
      pointRadius: 0
    }, {
      label: 'Faixa ideal de comercialização',
      data: limite_ideal,
      borderColor: '#6B8F71',
      borderWidth: 1.5,
      borderDash: [3, 4],
      pointRadius: 0
    }]
  };

  let myChart = new Chart(ctx_evolucao, {
    type: 'line',
    data: dados,
    options: {
      maintainAspectRatio: false,
      responsive: true,
      animation: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            filter: item => item.text !== 'Limite recomendado' && item.text !== 'Faixa ideal de comercialização',
            boxWidth: 12
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Horário da captura'
          }
        },
        y: {
          title: {
            display: true,
            text: '% da capacidade'
          },
          max: 100,
          beginAtZero: true
        }
      }
    }
  });

  proximaAtualizacao = setTimeout(() => atualizarGrafico(silo, dados, myChart), INTERVALO_ATUALIZACAO);
}

function atualizarGrafico(silo, dados, myChart) {

  fetch(`/medidas/tempo-real/${silo.id}`, { cache: 'no-store' }).then(function (response) {
    if (response.status == 200) {
      response.json().then(function (novoRegistro) {

        if (novoRegistro[0].momento_grafico == dados.labels[dados.labels.length - 1]) {
          console.log("Como não há dados novos para captura, o gráfico não atualizará.");
        } else {
          // Mantém no máximo 7 pontos: tira o mais antigo antes de incluir o novo
          if (dados.labels.length >= 7) {
            dados.labels.shift();
            dados.datasets[0].data.shift();
            dados.datasets[1].data.shift();
            dados.datasets[2].data.shift();
          }

          dados.labels.push(novoRegistro[0].momento_grafico);
          dados.datasets[0].data.push(Number(novoRegistro[0].porcentagem));
          dados.datasets[1].data.push(LIMITE_CRITICO);
          dados.datasets[2].data.push(LIMITE_IDEAL);

          myChart.update();
        }

        proximaAtualizacao = setTimeout(() => atualizarGrafico(silo, dados, myChart), INTERVALO_ATUALIZACAO);
      });
    } else {
      console.error('Nenhum dado encontrado ou erro na API');
      proximaAtualizacao = setTimeout(() => atualizarGrafico(silo, dados, myChart), INTERVALO_ATUALIZACAO);
    }
  })
    .catch(function (error) {
      console.error(`Erro na obtenção dos dados p/ gráfico: ${error.message}`);
      proximaAtualizacao = setTimeout(() => atualizarGrafico(silo, dados, myChart), INTERVALO_ATUALIZACAO);
    });
}


// ===== Painel de silos críticos =====
let siloNivel = document.getElementById("siloNivel");
let siloNome = document.getElementById("siloNome");
let siloStatus = document.getElementById("siloStatus");
let siloPct = document.getElementById("siloPct");
let siloCap = document.getElementById("siloCap");
let siloArm = document.getElementById("siloArm");

function atualizarSilo() {
  let criticos = 0;
  let posicao = -1;
  let maior = 0;

  // Procura o silo com maior ocupação entre os críticos
  for (let i = 0; i < silos.length; i++) {
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (silos[i].inoperante == false && porcentagem >= LIMITE_CRITICO) {
      criticos++;
      if (porcentagem > maior) {
        maior = porcentagem;
        posicao = i;
      }
    }
  }

  qtdCriticos.innerHTML = criticos + " crítico(s)";
  limiteTexto.innerHTML = LIMITE_CRITICO + "%";

  if (posicao == -1) {
    // Limpa o painel (a tela atualiza sozinha, então não pode sobrar o silo anterior)
    siloNome.innerHTML = "Nenhum silo crítico";
    siloNomeCard.innerHTML = "-";
    siloNomeBotao.innerHTML = "silos";
    siloCor.style.backgroundColor = "transparent";
    siloPct.innerHTML = "0%";
    siloStatus.innerHTML = "SEM ALERTA";
    siloArm.innerHTML = "-";
    siloCap.innerHTML = "-";
    siloLivre.innerHTML = "-";
    siloHora.innerHTML = "-";
    siloNivel.style.width = "0%";
    return;
  }

  let silo = silos[posicao];
  let nome = silo.nome + " · " + silo.grao;
  let livre = silo.capacidade - silo.armazenado;

  siloNome.innerHTML = nome;
  siloNomeCard.innerHTML = nome;
  siloNomeBotao.innerHTML = nome;
  siloCor.style.backgroundColor = coresGrao[silo.grao];
  siloPct.innerHTML = maior.toFixed(0) + "%";
  siloStatus.innerHTML = "CRÍTICO · " + maior.toFixed(0) + "%";
  siloArm.innerHTML = formatadorNumero.format(silo.armazenado) + " t";
  siloCap.innerHTML = formatadorNumero.format(silo.capacidade) + " t";
  siloLivre.innerHTML = formatadorNumero.format(livre) + " t";
  siloHora.innerHTML = silo.hora; // hora da última leitura do sensor

  siloNivel.style.width = maior + "%";
}

// Silos mais perto do limite (sem contar os críticos e os inoperantes)
function mostrarPreventivo() {
  let proximos = [];

  for (let i = 0; i < silos.length; i++) {
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (silos[i].inoperante == false && porcentagem < LIMITE_CRITICO) {
      proximos.push({ silo: silos[i], porcentagem: porcentagem });
    }
  }

  // Ordena do mais cheio para o mais vazio
  proximos.sort((a, b) => b.porcentagem - a.porcentagem);

  let lista = "";

  for (let i = 0; i < proximos.length && i < 3; i++) {
    let silo = proximos[i].silo;
    let porcentagem = proximos[i].porcentagem;
    let margem = LIMITE_CRITICO - porcentagem;

    lista += `
      <div class="Alerta_Silo">
        <div class="Alerta_Silo-linha">
          <span><span class="bolinha" style="background-color: ${coresGrao[silo.grao]};"></span> <b>${silo.nome} · ${silo.grao}</b></span>
          <b>${porcentagem.toFixed(0)}%</b>
        </div>
        <div class="Alerta_Silo-linha pequeno">
          <span>${formatadorNumero.format(silo.armazenado)} / ${formatadorNumero.format(silo.capacidade)} t</span>
          <span>Margem: ${margem.toFixed(0)}% até ${LIMITE_CRITICO}%</span>
        </div>
        <div class="kpi-barra clara">
          <div class="kpi-barra-nivel" style="width: ${porcentagem}%; background-color: ${coresGrao[silo.grao]};"></div>
        </div>
      </div>`;
  }

  if (lista == "") {
    lista = `<p class="alerta-texto">Nenhum silo ativo abaixo do limite.</p>`;
  }

  listaPreventivo.innerHTML = lista;
}


// ===== Atualização da tela =====
// Busca os silos de novo a cada INTERVALO_ATUALIZACAO e redesenha KPIs, menu e painéis
function atualizarTela() {
  obterSilos().then(function () {
    mostrarMenuSilos();
    mostrarKpis();
    atualizarSilo();
    mostrarPreventivo();

    setTimeout(atualizarTela, INTERVALO_ATUALIZACAO);
  });
}

// Primeira carga: busca os silos, desenha a tela e monta o gráfico
// do primeiro silo ativo (o que tem o sensor)
obterSilos().then(function () {
  mostrarMenuSilos();
  mostrarKpis();
  atualizarSilo();
  mostrarPreventivo();

  let silo_sensor = null;
  for (let i = 0; i < silos.length; i++) {
    if (silos[i].inoperante == false && silo_sensor == null) {
      silo_sensor = silos[i];
    }
  }

  if (silo_sensor != null) {
    obterDadosGrafico(silo_sensor);
  } else {
    siloGrafico.innerHTML = "nenhum silo ativo";
  }

  setTimeout(atualizarTela, INTERVALO_ATUALIZACAO);
});
