var empresaModel = require("../models/empresaModel");

// Sem o .catch, um erro do banco derruba o servidor (o Node encerra quando uma promessa falha sem tratamento)
function responderErro(res, erro) {
  console.log("Houve um erro na rota de empresas: ", erro.sqlMessage || erro.message);
  res.status(500).send("Erro no servidor: " + (erro.sqlMessage || erro.message));
}

function buscarPorCnpj(req, res) {
  var cnpj = req.query.cnpj;

  empresaModel.buscarPorCnpj(cnpj).then((resultado) => {
    res.status(200).json(resultado);
  }).catch((erro) => responderErro(res, erro));
}

function listar(req, res) {
  empresaModel.listar().then((resultado) => {
    res.status(200).json(resultado);
  }).catch((erro) => responderErro(res, erro));
}

function buscarPorId(req, res) {
  var id = req.params.id;

  empresaModel.buscarPorId(id).then((resultado) => {
    res.status(200).json(resultado);
  }).catch((erro) => responderErro(res, erro));
}

function cadastrar(req, res) {
  var cnpj = req.body.cnpj;
  var razaoSocial = req.body.razaoSocial;
  var emailContato = req.body.emailContato;

  empresaModel.buscarPorCnpj(cnpj).then((resultado) => {
    if (resultado.length > 0) {
      res
        .status(401)
        .json({ mensagem: `a empresa com o cnpj ${cnpj} já existe` });
    } else {
      return empresaModel.cadastrar(razaoSocial, cnpj, emailContato).then((resultado) => {
        res.status(201).json(resultado);
      });
    }
  }).catch((erro) => responderErro(res, erro));
}

module.exports = {
  buscarPorCnpj,
  buscarPorId,
  cadastrar,
  listar,
};
