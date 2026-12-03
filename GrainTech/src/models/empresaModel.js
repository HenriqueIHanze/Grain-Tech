var database = require("../database/config");

function buscarPorId(id) {
  var instrucaoSql = `SELECT * FROM empresas WHERE id_empresa = '${database.tratarTexto(id)}'`;

  return database.executar(instrucaoSql);
}

function listar() {
  var instrucaoSql = `SELECT id_empresa, razao_social, cnpj, email_contato FROM empresas`;

  return database.executar(instrucaoSql);
}

function buscarPorCnpj(cnpj) {
  var instrucaoSql = `SELECT * FROM empresas WHERE cnpj = '${database.tratarTexto(cnpj)}'`;

  return database.executar(instrucaoSql);
}

function cadastrar(razaoSocial, cnpj, emailContato) {
  var instrucaoSql = `INSERT INTO empresas (razao_social, documento_cnpj, cnpj, email_contato) VALUES ('${database.tratarTexto(razaoSocial)}', 'CNPJ', '${database.tratarTexto(cnpj)}', '${database.tratarTexto(emailContato)}')`;

  return database.executar(instrucaoSql);
}

module.exports = { buscarPorCnpj, buscarPorId, cadastrar, listar };
