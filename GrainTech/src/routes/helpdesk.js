var express = require("express");
var router = express.Router();

var helpDeskController = require("../controllers/helpdeskController");

router.post("/", function (req, res) {
  helpDeskController.createTicket(req, res);
});

module.exports = router;