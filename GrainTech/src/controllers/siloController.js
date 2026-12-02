var siloModel = require("../models/siloModel");

function buscarSilosPorEmpresa(req, res) {
  var idEmpresa = req.params.idEmpresa;

  siloModel.buscarSilosPorEmpresa(idEmpresa).then((resultado) => {
    if (resultado.length > 0) {
      res.status(200).json(resultado);
    } else {
      res.status(204).json([]);
    }
  }).catch(function (erro) {
    console.log(erro);
    console.log("Houve um erro ao buscar os aquarios: ", erro.sqlMessage);
    res.status(500).json(erro.sqlMessage);
  });
}


function alterarStatus(req, res) {
  var idSilo =req.params.idSilo;
  var status = req.body.statusServer;
  var motivo = req.body.motivoServer;

  if (status != "Ativo" && status != "Manutenção" && status != "Inativo") {
    res.status(400).send("Status inválido!");
  } else if (status != "Ativo" && (motivo == undefined || motivo == "")) {
    res.status(400).send("Motivo está undefined!");
  } else {


    siloModel.alterarStatus(idSilo, status, motivo)
      .then((resultado) => {
        res.status(201).json(resultado);
      }
      ).catch((erro) => {
        console.log(erro);
        console.log(
          "\nHouve um erro ao alterar o status do silo! Erro: ",
          erro.sqlMessage
        );
        res.status(500).json(erro.sqlMessage);
      });
  }
}

module.exports = {
  buscarSilosPorEmpresa,
  alterarStatus
}