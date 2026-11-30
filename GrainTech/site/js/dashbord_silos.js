let LIMITE_CRITICO = 90;

let silos = [
  { nome: "Silo 1", grao: "Soja",  capacidade: 2000, armazenado: 1450, inoperante: false },
  { nome: "Silo 2", grao: "Milho", capacidade: 1500, armazenado: 1390, inoperante: false },
  { nome: "Silo 3", grao: "Arroz", capacidade: 1800, armazenado: 1080, inoperante: true },
  { nome: "Silo 4", grao: "Soja",  capacidade: 1800, armazenado: 1260, inoperante: false },
  { nome: "Silo 5", grao: "Milho", capacidade: 1800, armazenado: 504,  inoperante: false },
  { nome: "Silo 6", grao: "Soja",  capacidade: 2200, armazenado: 2090, inoperante: false },
  {nome: "silo 7", grao: "Arroz", capacidade: 2200, armazenado: 1090, inoperante: false},
  {nome: "silo 8", grao: "Arroz", capacidade: 2000, armazenado: 1900, inoperante: false}
];

let abaAtual = "Todos";

function mostrarCabecalho() {
  let online = 0;

  for (let i = 0; i < silos.length; i++) {
    if (silos[i].inoperante == false) {
      online++;
    }
  }

  badgeOnline.innerHTML = online + " / " + silos.length + " silos online";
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

  if (grao == 'Todos') {
  document.getElementById("texto" + grao).innerHTML =
  grao + " (" + quantidade + " silos)";  
  } else { 
  document.getElementById("texto" + grao).innerHTML =
  grao + " (" + quantidade + " silos) · " + total + " t"; 
  }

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

// Desenha os cards dos silos
function mostrarCards() {
  let silos_exibir = "";

  for (let i = 0; i < silos.length; i++) {
    let silo = silos[i];

    if (abaAtual == "Todos" || silo.grao == abaAtual) {
      let porcentagem = (silo.armazenado / silo.capacidade) * 100;
      let livre = silo.capacidade - silo.armazenado;

      let classe = "";
      let status = "";
      let cor = "";
      let faixa = "";

      if (silo.inoperante) {
        classe = "inoperante";
        status = "Inoperante";
        cor = "#8A8F8A";
        faixa = "INOPERANTE";
      } else if (porcentagem >= LIMITE_CRITICO) {
        classe = "critico";
        status = "Ocupação crítica";
        cor = "#B83A2E";
        faixa = "SILO CRÍTICO";
      } else if (porcentagem >= 72) {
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
          <div class="card-faixa">${faixa}</div>
          <div class="card-corpo">
            <div class="mini-silo">
              <div class="mini-telhado"></div>
              <div class="mini-tubo">
                <div class="mini-nivel" style="height: ${porcentagem}%; background-color: ${cor};"></div>
              </div>
            </div>
            <div class="card-info">
              <h4>${silo.nome} · ${silo.grao}</h4>
              <p class="card-status">${status}</p>
              <strong class="card-pct">${porcentagem.toFixed(0)}%</strong>
            </div>
            <div class="card-detalhes">
              <p>Capacidade<br><b>${silo.capacidade} t</b></p>
              <p>Armazenado<br><b>${silo.armazenado} t</b></p>
              <p>Livre<br><b>${livre} t</b></p>
            </div>
          </div>
        </div>`;
    }
  }

  gradeCards.innerHTML = silos_exibir;
}

// Chamada quando clica numa aba
function trocarAba(grao) {
  abaAtual = grao;
  atualizarTela();
}

function atualizarTela() {
  atualizarAba("Todos");
  atualizarAba("Soja");
  atualizarAba("Milho");
  atualizarAba("Arroz");
  mostrarCards();
}

mostrarCabecalho();
atualizarTela();