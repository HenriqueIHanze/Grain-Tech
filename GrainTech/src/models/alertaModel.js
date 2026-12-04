var database = require("../database/config");

// Mesmo limite da dashboard (LIMITE_CRITICO no Dash.js)
var LIMITE_CRITICO = 90;

function registrarAlertaCritico(idSilo) {

  var instrucaoSql = `
    INSERT INTO silos_alertas (fk_silos, fk_alertas, fk_leituras_sensor, status_alertas)
    SELECT v.fk_silos, a.id_alerta, v.id_leitura, 'Ativo'
    FROM vw_leituras_silo AS v
        JOIN silo AS s ON v.fk_silos = s.id_silo
        JOIN alertas AS a ON a.notificacao_nivel = 'Crítico'
    WHERE v.id_leitura = (SELECT MAX(id_leitura) FROM leituras_sensor WHERE fk_silos = ${idSilo})
        AND s.status = 'Ativo'
        AND v.porcentagem >= ${LIMITE_CRITICO}
        AND NOT EXISTS (
            SELECT 1 FROM silos_alertas AS sa
            WHERE sa.fk_silos = ${idSilo}
                AND sa.data_hora >= NOW() - INTERVAL 10 MINUTE
        )
    LIMIT 1;
  `;

  console.log("Executando a instrução SQL: \n" + instrucaoSql);
  return database.executar(instrucaoSql);
}

module.exports = {
  registrarAlertaCritico
}
