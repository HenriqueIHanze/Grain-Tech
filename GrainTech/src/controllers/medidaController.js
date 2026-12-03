var medidaModel = require("../models/medidaModel");

function buscarUltimasMedidas(req, res) {

    // 7 leituras por silo no gráfico
    const limite_linhas = 7;

    // Uma empresa pode ter até 50 silos (validação do cadastro)
    const limite_busca = limite_linhas * 50;

    var idEmpresa = req.params.idEmpresa;

    if (!/^[0-9]+$/.test(idEmpresa)) {
        return res.status(400).send("idEmpresa inválido!");
    }

    console.log(`Recuperando as ultimas ${limite_linhas} medidas`);

    medidaModel.buscarUltimasMedidas(idEmpresa, limite_busca).then(function (resultado) {
        if (resultado.length > 0) {
            var quantidade_por_silo = {};
            var ultimas = [];

            for (var i = 0; i < resultado.length; i++) {
                var silo = resultado[i].fk_silos;

                if (quantidade_por_silo[silo] == undefined) {
                    quantidade_por_silo[silo] = 0;
                }

                if (quantidade_por_silo[silo] < limite_linhas) {
                    quantidade_por_silo[silo]++;
                    ultimas.push(resultado[i]);
                }
            }

            // O gráfico desenha da mais antiga para a mais nova
            ultimas.reverse();

            res.status(200).json(ultimas);
        } else {
            res.status(204).send("Nenhum resultado encontrado!")
        }
    }).catch(function (erro) {
        console.log(erro);
        console.log("Houve um erro ao buscar as ultimas medidas.", erro.sqlMessage);
        res.status(500).json(erro.sqlMessage);
    });
}


function buscarMedidasEmTempoReal(req, res) {

    var idEmpresa = req.params.idEmpresa;

    if (!/^[0-9]+$/.test(idEmpresa)) {
        return res.status(400).send("idEmpresa inválido!");
    }

    console.log(`Recuperando medidas em tempo real`);

    medidaModel.buscarMedidasEmTempoReal(idEmpresa).then(function (resultado) {
        if (resultado.length > 0) {
            res.status(200).json(resultado);
        } else {
            res.status(204).send("Nenhum resultado encontrado!")
        }
    }).catch(function (erro) {
        console.log(erro);
        console.log("Houve um erro ao buscar as ultimas medidas.", erro.sqlMessage);
        res.status(500).json(erro.sqlMessage);
    });
}

module.exports = {
    buscarUltimasMedidas,
    buscarMedidasEmTempoReal

}