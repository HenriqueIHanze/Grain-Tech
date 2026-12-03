var database = require("../database/config");

function buscarUltimasMedidas(idEmpresa, limite_linhas) {

    var instrucaoSql = `SELECT
                        l.id_leitura,
                        l.fk_silos,
                        l.porcentagem,
                        l.armazenado_ton,
                        l.data_hora,
                        l.momento_grafico
                    FROM vw_leituras_silo AS l
                        JOIN silo AS s ON l.fk_silos = s.id_silo
                        JOIN propriedades AS p ON s.fk_propriedades = p.id_propriedade
                    WHERE p.fk_empresas = ${idEmpresa}
                        AND s.status = 'Ativo'
                    ORDER BY l.id_leitura DESC LIMIT ${limite_linhas}`;

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Leitura mais recente dos silos ativos da empresa (usada para saber se chegou leitura nova)
function buscarMedidasEmTempoReal(idEmpresa) {

    var instrucaoSql = `SELECT
                        MAX(l.id_leitura) AS id_leitura
                    FROM vw_leituras_silo AS l
                        JOIN silo AS s ON l.fk_silos = s.id_silo
                        JOIN propriedades AS p ON s.fk_propriedades = p.id_propriedade
                    WHERE p.fk_empresas = ${idEmpresa}
                        AND s.status = 'Ativo'`;

    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

module.exports = {
    buscarUltimasMedidas,
    buscarMedidasEmTempoReal
}
