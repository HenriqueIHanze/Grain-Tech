var usuarioModel = require("../models/usuarioModel");
var empresaModel = require("../models/empresaModel");
var propriedadeModel = require("../models/propriedadeModel");
var siloModel = require("../models/siloModel");

function autenticar(req, res) {
    var email = req.body.emailServer;
    var senha = req.body.senhaServer;

    // Tira espaços que vêm sem querer antes/depois do email
    if (email != undefined) {
        email = String(email).trim();
    }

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
                    res.status(500).send("Erro no servidor: " + (erro.sqlMessage || erro.message));
                }
            );
    }

}

// Cadastro em 2 telas (cadastro.html + cadastro2.html), enviado de uma vez só.
// Ordem: empresa -> usuário -> propriedade -> grãos da propriedade -> silos
// Todas as validações acontecem ANTES do primeiro INSERT: se algo falhar no meio,
// a empresa ficaria criada sem usuário e a próxima tentativa diria "empresa já cadastrada".
function cadastrar(req, res) {
    // Tela 1
    var nome = texto(req.body.nomeServer);
    var cpf = somenteNumeros(req.body.cpfServer);
    var email = texto(req.body.emailServer);
    var senha = req.body.senhaServer;
    var razaoSocial = texto(req.body.razaoSocialServer);
    var cnpj = somenteNumeros(req.body.cnpjServer);
    // Tela 2
    var cidade = texto(req.body.cidadeServer);
    var rua = texto(req.body.ruaServer);
    var bairro = texto(req.body.bairroServer);
    var uf = texto(req.body.ufServer).toUpperCase();
    var qtdSilos = Number(req.body.qtdSilosServer);

    // Lista com os ids dos grãos marcados (ex: [1, 2]). Só aceita 1 (Soja), 2 (Milho) e 3 (Arroz).
    var listaGraos = [];
    if (Array.isArray(req.body.graosServer)) {
        for (var g = 0; g < req.body.graosServer.length; g++) {
            var idGrao = Number(req.body.graosServer[g]);
            if ((idGrao == 1 || idGrao == 2 || idGrao == 3) && listaGraos.indexOf(idGrao) == -1) {
                listaGraos.push(idGrao);
            }
        }
    }

    var endereco = `${rua} - ${bairro}`;

    // Os tamanhos máximos são os mesmos das colunas do banco (VARCHAR),
    // senão o MySQL recusa com "Data too long" e o cadastro dá erro 500.
    if (nome.length < 3 || nome.length > 100) {
        res.status(400).send("O nome precisa ter entre 3 e 100 caracteres!");
    } else if (cpf.length != 11) {
        res.status(400).send("O CPF precisa ter 11 números!");
    } else if (!emailValido(email) || email.length > 100) {
        res.status(400).send("Seu email está inválido!");
    } else if (senha == undefined || String(senha).length < 6) {
        res.status(400).send("Sua senha precisa ter pelo menos 6 caracteres!");
    } else if (razaoSocial.length < 2 || razaoSocial.length > 150) {
        res.status(400).send("A razão social precisa ter entre 2 e 150 caracteres!");
    } else if (cnpj.length != 14) {
        res.status(400).send("O CNPJ precisa ter 14 números!");
    } else if (cidade == "" || cidade.length > 100) {
        res.status(400).send("Preencha a cidade (até 100 caracteres)!");
    } else if (rua == "" || bairro == "" || endereco.length > 200) {
        res.status(400).send("Preencha rua e bairro (juntos até 200 caracteres)!");
    } else if (!/^[A-Z]{2}$/.test(uf)) {
        res.status(400).send("A UF precisa ter 2 letras (ex: MT)!");
    } else if (!Number.isInteger(qtdSilos) || qtdSilos < 1 || qtdSilos > 50) {
        res.status(400).send("A quantidade de silos precisa ser um número inteiro entre 1 e 50!");
    } else if (listaGraos.length == 0) {
        res.status(400).send("Marque pelo menos um grão que você produz!");
    } else {

        var nomePropriedade = `Propriedade ${cidade}`;

        usuarioModel.buscarPorEmailOuCpf(email, cpf)
            .then(function (resultadoUsuario) {
                if (resultadoUsuario.length > 0) {
                    // Lança o mesmo código de erro do MySQL para cair no catch abaixo
                    throw { code: "ER_DUP_ENTRY" };
                }

                return empresaModel.buscarPorCnpj(cnpj);
            })
            .then(function (resultadoEmpresa) {

                if (resultadoEmpresa.length > 0) {
                    // Empresa já cadastrada: não cria outra conta ligada a ela.
                    // (Antes o usuário entrava na empresa só por saber o CNPJ e via os silos de outra pessoa.)
                    throw { code: "EMPRESA_EXISTE" };
                }

                return empresaModel.cadastrar(razaoSocial, cnpj, email);
            })
            .then(function (resultadoNovaEmpresa) {
                var idEmpresa = resultadoNovaEmpresa.insertId;

                return usuarioModel.cadastrar(nome, email, cpf, senha, idEmpresa)
                    .then(function () {
                        return propriedadeModel.cadastrar(nomePropriedade, endereco, cidade, uf, qtdSilos, idEmpresa);
                    });
            })
            .then(function (resultadoPropriedade) {
                var idPropriedade = resultadoPropriedade.insertId;

                return propriedadeModel.cadastrarGraos(idPropriedade, listaGraos)
                    .then(function () {
                        return siloModel.cadastrar(qtdSilos, listaGraos, idPropriedade);
                    });
            })
            .then(function (resultado) {
                res.status(201).json(resultado);
            })
            .catch(function (erro) {
                console.log(erro);
                console.log(
                    "\nHouve um erro ao realizar o cadastro! Erro: ",
                    erro.sqlMessage || erro.message
                );

                if (erro.code == "ER_DUP_ENTRY") {
                    res.status(409).send("Email ou CPF já cadastrado!");
                } else if (erro.code == "EMPRESA_EXISTE") {
                    res.status(409).send("Já existe uma empresa cadastrada com esse CNPJ!");
                } else {
                    // Sem o "|| erro.message" a resposta ia vazia quando o erro não era do MySQL
                    res.status(500).send("Erro no servidor: " + (erro.sqlMessage || erro.message));
                }
            });
    }
}

// ===== Funções de apoio da validação =====

// Texto sem espaços nas pontas ("" quando não veio nada)
function texto(valor) {
    if (valor == undefined) {
        return "";
    }
    return String(valor).trim();
}

// Tira pontos, traços e barras (ex: "123.456.789-01" -> "12345678901")
function somenteNumeros(valor) {
    return texto(valor).replace(/\D/g, "");
}

// Mesmo teste de email usado no helpdeskController
function emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = {
    autenticar,
    cadastrar
}
