var database = require("../database/config")

function autenticar(email, senha) {
    console.log("ACESSEI O USUARIO MODEL \n \n\t\t >> Se aqui der erro de 'Error: connect ECONNREFUSED',\n \t\t >> verifique suas credenciais de acesso ao banco\n \t\t >> e se o servidor de seu BD está rodando corretamente. \n\n function entrar(): ", email)
    var instrucaoSql = `
        SELECT id_usuario AS id, nome, email, fk_empresas AS empresaId
        FROM usuarios
        WHERE email = '${database.tratarTexto(email)}' AND senha_hash = SHA2('${database.tratarTexto(senha)}', 256);
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Coloque os mesmos parâmetros aqui. Vá para a var instrucaoSql
function cadastrar(nome, email, cpf, senha, fkEmpresa) {
    console.log("ACESSEI O USUARIO MODEL \n \n\t\t >> Se aqui der erro de 'Error: connect ECONNREFUSED',\n \t\t >> verifique suas credenciais de acesso ao banco\n \t\t >> e se o servidor de seu BD está rodando corretamente. \n\n function cadastrar():", nome, email, cpf, fkEmpresa);

    // Insira exatamente a query do banco aqui, lembrando da nomenclatura exata nos valores
    //  e na ordem de inserção dos dados.
    var instrucaoSql = `
        INSERT INTO usuarios (nome, email, documento_cpf, cpf, senha_hash, fk_empresas)
        VALUES ('${database.tratarTexto(nome)}', '${database.tratarTexto(email)}', 'CPF', '${database.tratarTexto(cpf)}', SHA2('${database.tratarTexto(senha)}', 256), ${fkEmpresa});
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

// Usado no cadastro para não criar empresa/silos se o email ou CPF já existir
function buscarPorEmailOuCpf(email, cpf) {
    var instrucaoSql = `
        SELECT id_usuario FROM usuarios WHERE email = '${database.tratarTexto(email)}' OR cpf = '${database.tratarTexto(cpf)}';
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

module.exports = {
    autenticar,
    cadastrar,
    buscarPorEmailOuCpf
};
