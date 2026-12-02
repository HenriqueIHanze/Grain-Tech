var usuarioModel = require("../models/usuarioModel");
var empresaModel = require("../models/empresaModel");
var propriedadeModel = require("../models/propriedadeModel");
var siloModel = require("../models/siloModel");

function autenticar(req, res) {
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;

    if (email == undefined || email == "") {
        res.status(400).send("Seu email está undefined!");
    } else if (senha == undefined || senha == "") {
        res.status(400).send("Sua senha está indefinida!");
    } else {

        usuarioModel.autenticar(email, senha)
            .then(
                function (resultadoAutenticar) {
                    console.log(`\nResultados encontrados: ${resultadoAutenticar.length}`);
                    console.log(`Resultados: ${JSON.stringify(resultadoAutenticar)}`); // transforma JSON em String

                    if (resultadoAutenticar.length == 1) {
                        res.json({
                            id: resultadoAutenticar[0].id,
                            email: resultadoAutenticar[0].email,
                            nome: resultadoAutenticar[0].nome,
                            empresaId: resultadoAutenticar[0].empresaId
                        });
                    } else if (resultadoAutenticar.length == 0) {
                        res.status(403).send("Email e/ou senha inválido(s)");
                    } else {
                        res.status(403).send("Mais de um usuário com o mesmo login e senha!");
                    }
                }
            ).catch(
                function (erro) {
                    console.log(erro);
                    console.log("\nHouve um erro ao realizar o login! Erro: ", erro.sqlMessage);
                    res.status(500).json(erro.sqlMessage);
                }
            );
    }

}

// Cadastro em 2 telas (cadastro.html + cadastro2.html), enviado de uma vez só.
// Ordem: empresa -> usuário -> propriedade -> silos
// Se o CNPJ já existir, o usuário só é vinculado à empresa que já existe.
function cadastrar(req, res) {
    // Tela 1
    var nome = req.body.nomeServer;
    var cpf = req.body.cpfServer;
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;
    var razaoSocial = req.body.razaoSocialServer;
    var cnpj = req.body.cnpjServer;
    // Tela 2
    var cep = req.body.cep.server;
    var cidade = req.body.cidadeServer;
    var rua = req.body.ruaServer;
    var bairro = req.body.bairroServer;
    var uf = req.body.ufServer;
    var qtdSilos = Number(req.body.qtdSilosServer);
    var fkGrao = req.body.graoServer;

    // Faça as validações dos valores
    if (nome == undefined || nome == "") {
        res.status(400).send("Seu nome está undefined!");
    } else if (cpf == undefined || cpf.length != 11) {
        res.status(400).send("O CPF precisa ter 11 números!");
    } else if (email == undefined || email.indexOf("@") == -1) {
        res.status(400).send("Seu email está undefined!");
    } else if (senha == undefined || senha.length < 6) {
        res.status(400).send("Sua senha precisa ter pelo menos 6 caracter");
    } else if (razaoSocial == undefined || razaoSocial == "") {
        res.status(400).send("A razão social está undefined!");
    } else if (cnpj == undefined || cnpj.length != 14) {
        res.status(400).send("O CNPJ precisa ter 14 números");
    } else if (cidade == undefined || cidade == "") {
        res.status(400).send("A cidade está undefined!");
    } else if (uf == undefined || uf.length != 2) {
        res.status(400).send("A UF precisa ter 2 letras");
    } else if (!(qtdSilos > 0)) {
        res.status(400).send("A quantidade de silos precisa ser maior que zero");
    } else if (fkGrao == undefined || fkGrao == "") {
        res.status(400).send("Escolha o grão que você produz");
    } else {

        var endereco = `${rua}, ${bairro} - CEP ${cep}`;
        var nomePropriedade = `Propriedade ${cidade}`;

        // Passe os valores como parâmetro e vá para o arquivo usuarioModel.js
        usuarioModel.buscarPorEmailOuCpf(email, cpf)
            .then(function (resultadoUsuario) {
                if (resultadoUsuario.length > 0) {
                    // Lança o mesmo código de erro do MySQL para cair no catch abaixo
                    throw { code: "ER_DUP_ENTRY" };
                }
                return empresaModel.buscarPorCnpj(cnpj);
            }).then(function (resultadoEmpresa) {

                if (resultadoEmpresa.length > 0) {
                    // Empresa já existe: só cadastra o usuário nela
                    var idEmpresa = resultadoEmpresa[0].id_empresa;

                    return usuarioModel.cadastrar(nome, email, cpf, senha, idEmpresa);
                }

                // Empresa nova: cria empresa, usuário, propriedade e silos
                return empresaModel.cadastrar(razaoSocial, cnpj, email)
                    .then(function (resultadoNovaEmpresa) {
                        var idEmpresa = resultadoNovaEmpresa.insertid;

                        return usuarioModel.cadastrar(nome, email, cpf, senha, idEmpresa)
                            .then(function () {
                                return propriedadeModel.cadastrar(nomePropriedade, endereco, cidade, uf, qtdSilos, idEmpresa);
                            });
                    })
                    .then(function (resultadoPropriedade) {
                        return siloModel.cadastrar(qtdSilos, fkGrao, resultadoPropriedade.insertid);
                    });
            })
            .then(function (resultado) {
                res.status(201).json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                console.log(
                    "\nHouve um erro ao realizar o cadastro! Erro: ",
                    erro.sqlMessage
                );

                if (erro.code == "ER_DUP_ENTRY") {
                    res.status(409).send("Email ou CPF já cadastrados");
                } else {
                    res.status(500).json(erro.sqlMessage);
                }

            });
    }
}

module.exports = {
    autenticar,
    cadastrar
}
