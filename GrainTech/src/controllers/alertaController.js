var alertaModel = require("../models/alertaModel");

function registrarAlertaCritico(req, res) {
  var idSilo = req.params.idSilo;

  // O id vai direto no SQL: só aceita número (ex: "undefined" quando a sessão acabou)
  if (!/^[0-9]+$/.test(idSilo)) {
    return res.status(400).send("idSilo inválido!");
  }

  alertaModel.registrarAlertaCritico(idSilo).then((resultado) => {
    if (resultado.affectedRows > 0) {
      // Gravou uma linha nova em silos_alertas
      res.status(201).json(resultado);
    } else {
      // Nada gravado: silo não está crítico, não está Ativo ou já tem alerta nos últimos 10 minutos
      res.status(200).json(resultado);
    }
  }).catch(function (erro) {
    console.log(erro);
    console.log("Houve um erro ao registrar o alerta crítico: ", erro.sqlMessage);
    res.status(500).json(erro.sqlMessage);
  });
}

module.exports = {
  registrarAlertaCritico
}
