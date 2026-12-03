var database = require("../database/config");

function cadastrar(nomePropriedade, endereco, cidade, uf, qtdSilo, fkEmpresa) {
  var instrucaoSql = `
    INSERT INTO propriedades (nome_propriedade, endereco, cidade, uf, qtd_silo, fk_empresas)
    VALUES ('${nomePropriedade}', '${endereco}', '${cidade}', '${uf}', ${qtdSilo}, ${fkEmpresa});
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

module.exports = { cadastrar };
