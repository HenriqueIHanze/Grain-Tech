var siloModel = require("../models/siloModel");

function buscarSilosPorEmpresa(req, res) {
  var idEmpresa = req.params.idEmpresa;

  // O id vai direto no SQL: só aceita número (ex: "undefined" quando a sessão acabou)
  if (!/^[0-9]+$/.test(idEmpresa)) {
    return res.status(400).send("idEmpresa inválido!");
  }

  siloModel.buscarSilosPorEmpresa(idEmpresa).then((resultado) => {
    if (resultado.length > 0) {
      res.status(200).json(resultado);
    } else {
      res.status(204).json([]);
    }
  }).catch(function (erro) {
    console.log(erro);
    console.log("Houve um erro ao buscar os silos: ", erro.sqlMessage);
    res.status(500).json(erro.sqlMessage);
  });
}

function alterarStatus(req, res) {
  var idSilo = req.params.idSilo;
  var status = req.body.statusServer;
  var motivo = req.body.motivoServer;

  if (!/^[0-9]+$/.test(idSilo)) {
    res.status(400).send("idSilo inválido!");
  } else if (status != "Ativo" && status != "Manutencao" && status != "Inativo") {
    res.status(400).send("status inválido!");
  } else if (status != "Ativo" && (motivo == undefined || motivo == "")) {
    res.status(400).send("motivo está undefined!");
  } else if (motivo != undefined && String(motivo).length > 100) {
    // motivo_inoperante é VARCHAR(100) no banco
    res.status(400).send("O motivo pode ter no máximo 100 caracteres!");
  } else {

    siloModel.alterarStatus(idSilo, status, motivo)
      .then((resultado) => {
        res.status(200).json(resultado);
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
