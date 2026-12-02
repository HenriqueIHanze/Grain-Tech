var database = require("../database/config");

// Últimas leituras do sensor de um silo, já em % de ocupação (view vw_leituras_silo)
function buscarUltimasMedidas(idSilo, limite_linhas) {

    var instrucaoSql = `SELECT 
                        porcentagem,
                        armazenado_ton,
                        data_hora,
                        momento_grafico
                    FROM vw_leituras_silo
                    WHERE fk_silos = ${idSilo}
                    ORDER BY id_leitura DESC LIMIT ${limite_linhas}`;

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function buscarMedidasEmTempoReal(idSilo) {

    var instrucaoSql = `SELECT 
                        porcentagem,
                        armazenado_ton,
                        momento_grafico, 
                        fk_silos 
                        FROM vw_leituras_silo WHERE fk_silos = ${idSilo} 
                    ORDER BY id_leitura DESC LIMIT 1`;

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

module.exports = {
    buscarUltimasMedidas,
    buscarMedidasEmTempoReal
}
