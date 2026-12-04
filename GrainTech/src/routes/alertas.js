var express = require("express");
var router = express.Router();

var alertaController = require("../controllers/alertaController");

// Chamada pela Dashboard Geral quando um silo aparece como CRÍTICO
router.post("/critico/:idSilo", function (req, res) {
  alertaController.registrarAlertaCritico(req, res);
});

module.exports = router;