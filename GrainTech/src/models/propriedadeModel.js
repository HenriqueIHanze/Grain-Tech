var database = require("../database/config");

function cadastrar(nomePropriedade, endereco, cidade, uf, qtdSilo, fkEmpresa) {
  var instrucaoSql = `
    INSERT INTO propriedades (nome_propriedade, endereco, cidade, uf, qtd_silo, fk_empresas)
    VALUES ('${database.tratarTexto(nomePropriedade)}', '${database.tratarTexto(endereco)}', '${database.tratarTexto(cidade)}', '${database.tratarTexto(uf)}', ${qtdSilo}, ${fkEmpresa});
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

// Grava os grãos marcados no cadastro na tabela propriedades_graos (1 linha por grão)
function cadastrarGraos(fkPropriedade, listaGraos) {
  var valores = [];

  for (var i = 0; i < listaGraos.length; i++) {
    valores.push(`(${fkPropriedade}, ${listaGraos[i]})`);
  }

  var instrucaoSql = `
    INSERT INTO propriedades_graos (fk_propriedades, fk_graos)
    VALUES ${valores.join(", ")};
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

module.exports = { cadastrar, cadastrarGraos };
