var express = require("express");
var router = express.Router();

var siloController = require("../controllers/siloController");

router.get("/:idEmpresa", function (req, res) {
  siloController.buscarSilosPorEmpresa(req, res);
});

router.put("/status/:idSilo", function (req, res) {
  siloController.alterarStatus(req, res);
});

module.exports = router;
