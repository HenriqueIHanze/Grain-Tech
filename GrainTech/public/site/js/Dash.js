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
        hora: registro.hora_leitura || "-",
        alerta: registro.ultimo_alerta || ""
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

  // Primeira KPI: quantidade de silos críticos (os ids continuam os da antiga "Condição Operacional")
  let condicao = criticos + " de " + online + " silos";
  let texto = "";
  let cor = "";

  if (criticos == 0) {
    texto = "Nenhum silo ativo com ocupação a partir de " + LIMITE_CRITICO + "%";
    cor = "#6B8F71";
  } else {
    texto = "Ocupação a partir de " + LIMITE_CRITICO + "% · Verifique antes de novas entradas";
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


// ===== Grafico de linha: ocupação dos silos ATIVOS da empresa (tempo real) =====
// O gráfico é construído com três funções (mesmo padrão do web-data-viz):
// 1. obterDadosGrafico -> Traz as últimas leituras de cada silo do banco para montar o gráfico da primeira vez
// 2. plotarGrafico -> Monta o gráfico com os dados trazidos e exibe em tela (uma linha por silo)
// 3. atualizarGrafico -> A cada 2 segundos confere se chegou leitura nova e, se chegou, redesenha as linhas
const ctx_evolucao = document.getElementById('Evolucao');
let proximaAtualizacao;

// Cores das linhas: cada silo ganha uma cor (silos com o mesmo grão não ficam iguais)
const coresSilos = ['#D9A02B', '#3A7CA5', '#6B8F71', '#8E5572', '#C46A2F', '#4A4E69', '#2A9D8F', '#9C6644'];

// id_leitura mais recente já desenhado no gráfico
let ultima_leitura_grafico = 0;

function obterDadosGrafico() {

  siloGrafico.innerHTML = "silos ativos";

  if (proximaAtualizacao != undefined) {
    clearTimeout(proximaAtualizacao);
  }

  fetch(`/medidas/ultimas/${idEmpresa}`, { cache: 'no-store' }).then(function (response) {
    if (response.status == 200) {
      response.json().then(function (resposta) {
        console.log(`Dados recebidos: ${JSON.stringify(resposta)}`);

        plotarGrafico(resposta);
      });
    } else {
      // 204 = a empresa ainda não tem leituras | 500 = erro no SQL (veja o terminal do node)
      console.error(`Gráfico sem dados: a rota /medidas/ultimas/${idEmpresa} respondeu ${response.status}`);
      siloGrafico.innerHTML = "sem leituras";
      plotarGrafico([]);
    }
  })
    .catch(function (error) {
      console.error(`Erro na obtenção dos dados p/ gráfico: ${error.message}`);
    });
}

// Transforma as leituras (de vários silos) na estrutura do Chart.js:
// labels = horários das capturas; um dataset por silo, com null onde aquele silo não tem leitura no horário
function montarDados(resposta) {
  let labels = [];
  let datas = [];
  let limite_critico = [];
  let limite_ideal = [];

  // Horários, na ordem em que vieram do banco (do mais antigo para o mais novo), sem repetir
  // A comparação usa data_hora (data + hora), pois o mesmo horário pode aparecer em dias diferentes
  for (let i = 0; i < resposta.length; i++) {
    if (datas.indexOf(resposta[i].data_hora) == -1) {
      datas.push(resposta[i].data_hora);
      labels.push(resposta[i].momento_grafico);
      limite_critico.push(LIMITE_CRITICO);
      limite_ideal.push(LIMITE_IDEAL);
    }
  }

  let datasets = [];

  // Uma linha para cada silo ATIVO da empresa que tem leitura (silo em manutenção não aparece)
  for (let i = 0; i < silos.length; i++) {
    if (silos[i].inoperante == true) {
      continue;
    }

    let dados_silo = [];
    let tem_leitura = false;

    for (let j = 0; j < labels.length; j++) {
      dados_silo.push(null);
    }

    for (let j = 0; j < resposta.length; j++) {
      let registro = resposta[j];

      if (registro.fk_silos == silos[i].id) {
        dados_silo[datas.indexOf(registro.data_hora)] = Number(registro.porcentagem);
        tem_leitura = true;

        if (registro.id_leitura > ultima_leitura_grafico) {
          ultima_leitura_grafico = registro.id_leitura;
        }
      }
    }

    if (tem_leitura) {
      let cor = coresSilos[i % coresSilos.length];

      datasets.push({
        label: silos[i].nome + ' · ' + silos[i].grao,
        data: dados_silo,
        borderWidth: 2,
        borderColor: cor,
        backgroundColor: cor,
        spanGaps: true,
        tension: 0.1
      });
    }
  }

  datasets.push({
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
  });

  return { labels: labels, datasets: datasets };
}

function plotarGrafico(resposta) {

  let dados = montarDados(resposta);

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

  proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
}

function atualizarGrafico(myChart) {

  fetch(`/medidas/tempo-real/${idEmpresa}`, { cache: 'no-store' }).then(function (response) {
    if (response.status == 200) {
      response.json().then(function (novoRegistro) {

        if (novoRegistro[0].id_leitura == null || novoRegistro[0].id_leitura <= ultima_leitura_grafico) {
          console.log("Como não há dados novos para captura, o gráfico não atualizará.");
          proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
        } else {
          // Chegou leitura nova: busca de novo as últimas de cada silo e redesenha as linhas
          fetch(`/medidas/ultimas/${idEmpresa}`, { cache: 'no-store' }).then(function (resposta) {
            if (resposta.status == 200) {
              return resposta.json();
            }
            return [];
          }).then(function (leituras) {
            myChart.data = montarDados(leituras);
            myChart.update();

            proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
          }).catch(function (error) {
            console.error(`Erro na obtenção dos dados p/ gráfico: ${error.message}`);
            proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
          });
        }
      });
    } else {
      console.error('Nenhum dado encontrado ou erro na API');
      proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
    }
  })
    .catch(function (error) {
      console.error(`Erro na obtenção dos dados p/ gráfico: ${error.message}`);
      proximaAtualizacao = setTimeout(() => atualizarGrafico(myChart), INTERVALO_ATUALIZACAO);
    });
}


// ===== Painel vermelho: silos críticos =====
// Lista TODOS os silos ativos a partir do LIMITE_CRITICO, do mais cheio para o menos cheio
function atualizarSilo() {
  let criticos = [];

  for (let i = 0; i < silos.length; i++) {
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (silos[i].inoperante == false && porcentagem >= LIMITE_CRITICO) {
      criticos.push({ silo: silos[i], porcentagem: porcentagem });
    }
  }

  // Ordena do mais cheio para o mais vazio
  criticos.sort((a, b) => b.porcentagem - a.porcentagem);

  limiteTexto.innerHTML = LIMITE_CRITICO + "%";

  // Pede para o banco gravar o alerta em silos_alertas (rota POST /alertas/critico/:idSilo)
  for (let i = 0; i < criticos.length; i++) {
    registrarAlertaCritico(criticos[i].silo);
  }

  let lista = "";

  for (let i = 0; i < criticos.length; i++) {
    let silo = criticos[i].silo;
    let porcentagem = criticos[i].porcentagem;
    let livre = silo.capacidade - silo.armazenado;

    // Se o banco já registrou o alerta (tabela alertas), mostra o horário dele
    let textoAlerta = "Última leitura: " + silo.hora;
    if (silo.alerta != "") {
      textoAlerta = "Alerta registrado: " + silo.alerta;
    }

    lista += `
      <div class="Alerta_Silo">
        <div class="Alerta_Silo-linha">
          <span><span class="bolinha" style="background-color: ${coresGrao[silo.grao]};"></span> <b>${silo.nome} · ${silo.grao}</b></span>
          <span class="status">CRÍTICO · ${porcentagem.toFixed(0)}%</span>
        </div>
        <div class="Alerta_Silo-linha">
          <span>${formatadorNumero.format(silo.armazenado)} / ${formatadorNumero.format(silo.capacidade)} t</span>
          <span>Restam ${formatadorNumero.format(livre)} t</span>
        </div>
        <div class="kpi-barra clara">
          <div class="silo-nivel" style="width: ${porcentagem}%;"></div>
        </div>
        <div class="Alerta_Silo-linha pequeno">
          <span>${textoAlerta}</span>
          <a href="dashbord_silos.html">Ver silo →</a>
        </div>
      </div>`;
  }

  if (lista == "") {
    lista = `<p class="alerta-texto">Nenhum silo crítico no momento.</p>`;
  }

  listaCriticos.innerHTML = lista;
}

// Horário da leitura que já foi enviada de cada silo (evita mandar a mesma leitura a cada 2 s)
let alertas_enviados = {};

// Grava o alerta crítico no banco. Quem decide se grava é o servidor:
// ele confere se o silo está Ativo, se a última leitura está a partir de 90%
// e se não tem alerta desse silo nos últimos 10 minutos
function registrarAlertaCritico(silo) {
  if (alertas_enviados[silo.id] == silo.hora) {
    return;
  }
  alertas_enviados[silo.id] = silo.hora;

  fetch(`/alertas/critico/${silo.id}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    }
  }).then(function (resposta) {
    if (resposta.status == 201) {
      console.log(`Alerta crítico registrado para o ${silo.nome}`);
    } else if (resposta.status != 200) {
      console.error(`Erro ao registrar alerta: a rota /alertas/critico/${silo.id} respondeu ${resposta.status}`);
    }
  }).catch(function (erro) {
    console.error(`Erro ao registrar alerta crítico: ${erro.message}`);
  });
}

// Silos em observação: ativos, a partir do LIMITE_IDEAL e abaixo do LIMITE_CRITICO
function mostrarPreventivo() {
  let proximos = [];

  for (let i = 0; i < silos.length; i++) {
    let porcentagem = (silos[i].armazenado / silos[i].capacidade) * 100;

    if (silos[i].inoperante == false && porcentagem >= LIMITE_IDEAL && porcentagem < LIMITE_CRITICO) {
      proximos.push({ silo: silos[i], porcentagem: porcentagem });
    }
  }

  // Ordena do mais cheio para o mais vazio
  proximos.sort((a, b) => b.porcentagem - a.porcentagem);

  let lista = "";

  for (let i = 0; i < proximos.length; i++) {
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
    lista = `<p class="alerta-texto">Nenhum silo em observação (entre ${LIMITE_IDEAL}% e ${LIMITE_CRITICO}%).</p>`;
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
// com as últimas leituras de todos os silos da empresa
obterSilos().then(function () {
  mostrarMenuSilos();
  mostrarKpis();
  atualizarSilo();
  mostrarPreventivo();

  obterDadosGrafico();

  setTimeout(atualizarTela, INTERVALO_ATUALIZACAO);
});
