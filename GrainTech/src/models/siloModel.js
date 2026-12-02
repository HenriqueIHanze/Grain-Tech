var database = require("../database/config");

// Silos da empresa com a última leitura do sensor (view vw_silos_empresa)
function buscarSilosPorEmpresa(empresaId) {

  var instrucaoSql = `
    SELECT * FROM vw_silos_empresa
    WHERE fk_empresas = ${empresaId}
    ORDER BY id_silo;
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

// Cria "qtdSilo" silos de uma vez, todos com o grão escolhido no cadastro.
// Como o cadastro não pede as medidas, usamos as mesmas do "Silo 01" do script do banco.
// Eles nascem em manutenção, pois ainda não têm sensor.
function cadastrar(qtdSilo, fkGrao, fkPropriedade) {

  var valores = [];

  for (var i = 1; i <= qtdSilo; i++) {
    var numero = i < 10 ? "0" + i : i;
    valores.push(`('Silo ${numero}', 10.00, 6.00, 0.00, 300.00, 'Manutencao', 'Aguardando instalação do sensor', ${fkGrao}, ${fkPropriedade})`);
  }

  var instrucaoSql = `
    INSERT INTO silo (nome_silo, altura_m, diametro_m, altura_cone_m, capacidade_max_ton, status, motivo_inoperante, fk_graos, fk_propriedades)
    VALUES ${valores.join(", ")};
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

// Popup "Tornar inoperante / Reativar"
function alterarStatus(idSilo, status, motivo) {

  var motivoSql = motivo == null || motivo == "" ? "NULL" : `'${motivo}'`;

  var instrucaoSql = `
    UPDATE silo
    SET status = '${status}', motivo_inoperante = ${motivoSql}, data_atualizacao = NOW()
    WHERE id_silo = ${idSilo};
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

module.exports = {
  buscarSilosPorEmpresa,
  cadastrar,
  alterarStatus
}
