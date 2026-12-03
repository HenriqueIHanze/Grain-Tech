var express = require("express");
var router = express.Router();

var contatoController = require("../controllers/contatoControllers");

// Formulário de contato do site institucional -> cria um lead no Jira
router.post("/", function (req, res) {
  contatoController.criarContato(req, res);
});

module.exports = router;
