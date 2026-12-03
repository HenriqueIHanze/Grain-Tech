var mysql = require("mysql2");

// CONEXÃO DO BANCO MYSQL SERVER
var mySqlConfig = {
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
    // Necessário no MySQL 8 (senha caching_sha2_password) sem SSL.
    // Sem isso a conexão pode falhar com "Server requested authentication using caching_sha2_password".
    allowPublicKeyRetrieval: true
};

function executar(instrucao) {

    if (process.env.AMBIENTE_PROCESSO !== "producao" && process.env.AMBIENTE_PROCESSO !== "desenvolvimento") {
        console.log("\nO AMBIENTE (produção OU desenvolvimento) NÃO FOI DEFINIDO EM .env OU dev.env OU app.js\n");
        return Promise.reject("AMBIENTE NÃO CONFIGURADO EM .env");
    }

    return new Promise(function (resolve, reject) {
        var conexao = mysql.createConnection(mySqlConfig);
        conexao.connect();
        conexao.query(instrucao, function (erro, resultados) {
            conexao.end();
            if (erro) {
                reject(erro);
                return;
            }
            console.log(resultados);
            resolve(resultados);
        });
        conexao.on('error', function (erro) {
            return ("ERRO NO MySQL SERVER: ", erro.sqlMessage);
        });
    });
}

// Deixa um texto seguro para ir entre aspas simples no SQL.
// Sem isso, um nome como "D'Ávila" (ou uma senha com ') quebra o comando e o cadastro dá erro.
function tratarTexto(valor) {
    return String(valor).replace(/\\/g, "\\\\").replace(/'/g, "''");
}

module.exports = {
    executar,
    tratarTexto
};