drop database if exists GrainTech;
CREATE DATABASE GrainTech;
USE GrainTech;

-- ===================================
-- EMPRESAS
-- ===================================
CREATE TABLE empresas (
    id_empresa INT AUTO_INCREMENT PRIMARY KEY,
    razao_social VARCHAR(150) NOT NULL,
    documento_cnpj VARCHAR(4) NOT NULL,
    cnpj VARCHAR(14) NOT NULL,
    inscricao_estadual_produtor VARCHAR(20),
    telefone VARCHAR(20),
    email_contato VARCHAR(100) NOT NULL,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_cnpj (cnpj),
    CONSTRAINT chk_documento_cnpj CHECK (documento_cnpj IN ('CNPJ')),
    CONSTRAINT chk_tamanho_cnpj CHECK (
    (documento_cnpj = 'CNPJ' AND CHAR_LENGTH(cnpj) <= 14))
);

-- ===================================
-- USUARIOS
-- ===================================
CREATE TABLE usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    documento_cpf VARCHAR(3) NOT NULL,
    cpf VARCHAR (11) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_email (email),
    UNIQUE KEY uk_cpf (cpf),
    fk_empresas INT NOT NULL,
    CONSTRAINT chk_documento_cpf CHECK (documento_cpf IN ('CPF')),
    CONSTRAINT cfk_usuarios_empresa FOREIGN KEY (fk_empresas) REFERENCES empresas (id_empresa)
);

-- ===================================
-- PROPRIEDADES
-- ===================================
CREATE TABLE propriedades (
    id_propriedade INT AUTO_INCREMENT PRIMARY KEY,
    nome_propriedade VARCHAR(100) NOT NULL,
    endereco VARCHAR(200),
    cidade VARCHAR(100),
    uf CHAR(2),
    qtd_silo INT NOT NULL DEFAULT 0,
    tipo_conectividade VARCHAR(10) DEFAULT '4G',
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
     fk_empresas INT NOT NULL,
    CONSTRAINT chk_tipo_conectividade CHECK (tipo_conectividade IN ('4G', 'LoRaWAN', 'Satelite')),
    CONSTRAINT cfk_propriedade_empresa FOREIGN KEY (fk_empresas) REFERENCES empresas (id_empresa)
);

-- ===================================
-- GRAOS
-- ===================================
CREATE TABLE graos (
    id_grao INT AUTO_INCREMENT PRIMARY KEY,
    nome_grao VARCHAR(50) NOT NULL,
    densidade_kg_m3 DECIMAL(6,2) NOT NULL,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_nome_grao (nome_grao)
);

-- ===================================
-- PROPRIEDADES_GRAOS (Relaciona propriedades a múltiplos grãos selecionados no cadastro do site)
-- ===================================
CREATE TABLE propriedades_graos (
    id_propriedade_grao INT AUTO_INCREMENT PRIMARY KEY,
    fk_propriedades INT NOT NULL,
    fk_graos INT NOT NULL,
    CONSTRAINT fk_prop_grao_propriedade FOREIGN KEY (fk_propriedades) REFERENCES propriedades (id_propriedade),
    CONSTRAINT fk_prop_grao_graos FOREIGN KEY (fk_graos) REFERENCES graos (id_grao)
);

-- ===================================
-- COTACOES_MERCADO (corrigida — parâmetros de cálculo, não vendas)
-- ===================================
CREATE TABLE cotacoes_mercado (
    id_cotacao INT AUTO_INCREMENT PRIMARY KEY,
    preco_saca DECIMAL(8,2) NOT NULL,
    icms_percentual DECIMAL(5,2) NOT NULL DEFAULT 0,
    funrural_percentual DECIMAL(5,2) NOT NULL DEFAULT 0,
    data_cotacao DATE NOT NULL,
    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_grao_data (fk_graos, data_cotacao),
    fk_graos INT NOT NULL,
    CONSTRAINT cfk_cotacoes_graos FOREIGN KEY (fk_graos) REFERENCES graos (id_grao)
);

-- ===================================
-- SILOS
-- Inclui altura_cone_m (Pedro) para suportar silos de fundo cônico,
-- previsto no Documento de TI. status ganha 'Manutencao' (Gabriel).
-- ===================================
CREATE TABLE silo (
id_silo INT AUTO_INCREMENT PRIMARY KEY,
nome_silo VARCHAR(100) NOT NULL,
altura_m DECIMAL(5,2) NOT NULL,
diametro_m DECIMAL(5,2) NOT NULL,
altura_cone_m DECIMAL(5,2) NOT NULL DEFAULT 0,
capacidade_max_ton DECIMAL(10,2) NOT NULL,
status VARCHAR(15) DEFAULT 'Ativo',
motivo_inoperante varchar(200),
data_instalacao DATETIME DEFAULT CURRENT_TIMESTAMP,
data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
data_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
fk_graos INT NOT NULL,
fk_propriedades INT NOT NULL,
CONSTRAINT chk_status_silo CHECK (status IN ('Ativo', 'Inativo', 'Manutencao')),
CONSTRAINT cfk_silos_Graos FOREIGN KEY (fk_graos) REFERENCES graos (id_grao),
CONSTRAINT cfk_silos_propriedades FOREIGN KEY (fk_propriedades) REFERENCES propriedades (id_propriedade)
);

-- ===================================
-- LEITURAS_SENSOR
-- Inclui nivel_ocupacao (Victor/Rodrigo): valor por leitura, não
-- fixo no silo — evita o problema de campo desatualizado.
-- ===================================
CREATE TABLE leituras_sensor (
id_leitura INT AUTO_INCREMENT PRIMARY KEY,
distancia_lida_m DECIMAL(5,2) NOT NULL,
volume_calculado_m3 DECIMAL(10,2),
nivel_ocupacao VARCHAR(15),
data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
fk_silos INT NOT NULL,
CONSTRAINT chk_nivel_ocupacao CHECK (nivel_ocupacao IN ('Baixo', 'Medio', 'Alto', 'Ultrapassado')),
CONSTRAINT cfk_leituras_silos FOREIGN KEY (fk_silos) REFERENCES silo (id_silo)
);

-- =====================================
-- ALERTAS (Tipos de Alerta e notificações da dashboard)
-- =====================================
CREATE TABLE alertas (
id_alerta INT AUTO_INCREMENT PRIMARY KEY,
titulo VARCHAR(45) NOT NULL,
mensagem VARCHAR(100),
notificacao_nivel VARCHAR(20) NOT NULL,
CONSTRAINT chk_tipo_nivel CHECK (notificacao_nivel IN ('Estável', 'Atenção', 'Crítico'))
);
-- ========================================
-- SILOS_ALERTAS (um silo pode ter diferentes alertas ao decorrer do tempo e 1 alerta pode estar em vários silos)
-- ========================================
CREATE TABLE silos_alertas (
id_silos_alertas INT PRIMARY KEY AUTO_INCREMENT,
fk_silos INT NOT NULL,
fk_alertas INT NOT NULL,
fk_leituras_sensor INT,
data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
status_alertas VARCHAR(20) DEFAULT 'Ativo',
CONSTRAINT fk_silo_alerta_silo FOREIGN KEY (fk_silos) REFERENCES silo (id_silo),
CONSTRAINT fk_silo_alerta_alerta FOREIGN KEY (fk_alertas) REFERENCES alertas (id_alerta),
CONSTRAINT fk_silo_alerta_leitura FOREIGN KEY (fk_leituras_sensor) REFERENCES leituras_sensor (id_leitura)
);

-- Inserçoes

-- ===================================
-- GRAOS
-- ===================================
INSERT INTO graos (id_grao, nome_grao, densidade_kg_m3) VALUES
(1, 'Soja', 750.00),
(2, 'Milho', 720.00),
(3, 'Arroz', 580.00),
(4, 'Trigo', 770.00);

-- ===================================
-- COTACOES_MERCADO
-- ===================================
INSERT INTO cotacoes_mercado (id_cotacao, fk_graos, preco_saca, icms_percentual, funrural_percentual, data_cotacao) VALUES
(1, 1, 120.50, 7.00, 1.20, '2026-09-01'),
(2, 1, 121.30, 7.00, 1.20, '2026-09-05'),
(3, 2, 60.00, 7.00, 1.20, '2026-09-01'),
(4, 2, 59.20, 7.00, 1.20, '2026-09-05'),
(5, 3, 105.00, 7.00, 1.20, '2026-09-01'),
(6, 4, 98.00, 7.00, 1.20, '2026-09-01');

-- ===================================
-- EMPRESAS
-- ===================================
INSERT INTO empresas (id_empresa, razao_social, documento_cnpj, cnpj, inscricao_estadual_produtor, telefone, email_contato) VALUES
(1, 'João Pereira Produtor Rural', 'CNPJ', '12345678901122', '123.4567', '(65) 99111-0001', 'joao.pereira@email.com'),
(2, 'Fazendas Reunidas do Cerrado Ltda', 'CNPJ', '12345678000101', NULL, '(65) 3333-1000', 'contato@cerradoagro.com.br'),
(3, 'Agropecuária Vale Verde S.A.', 'CNPJ', '23456789000102', NULL, '(51) 3333-2000', 'contato@valeverde.com.br'),
(4, 'Marcos Silva Produtor Rural', 'CNPJ', '23456789012131', '234.5678', '(46) 99111-0002', 'marcos.silva@email.com'),
(5, 'Coamo Agroindustrial Cooperativa', 'CNPJ', '34567890000103', NULL, '(44) 3333-3000', 'ti@coamo.com.br');

-- ===================================
-- USUARIOS
-- ===================================
INSERT INTO usuarios (id_usuario, fk_empresas, nome, email, documento_cpf, cpf, senha_hash) VALUES
(1, 1, 'João Pereira', 'joao.pereira@email.com', 'CPF', '67891012131', SHA2('Senha@123', 256)),
(2, 2, 'Ana Souza', 'ana.souza@cerradoagro.com.br', 'CPF', '56789101213', SHA2('Senha@123', 256)),
(3, 2, 'Pedro Lima', 'pedro.lima@cerradoagro.com.br', 'CPF', '45678910123', SHA2('Senha@123', 256)),
(4, 3, 'Carlos Menezes', 'carlos.menezes@valeverde.com.br', 'CPF', '34567891012', SHA2('Senha@123', 256)),
(5, 4, 'Marcos Silva', 'marcos.silva@email.com', 'CPF', '23456789101', SHA2('Senha@123', 256)),
(6, 5, 'Fernanda Lima', 'fernanda.lima@coamo.com.br', 'CPF', '12345678910', SHA2('Senha@123', 256));

-- ===================================
-- PROPRIEDADES
-- ===================================
INSERT INTO propriedades (id_propriedade, fk_empresas, nome_propriedade, endereco, cidade, uf, qtd_silo, tipo_conectividade) VALUES
(1, 1, 'Fazenda São João', 'Rodovia MT-020, km 45', 'Sorriso', 'MT', 2, 'LoRaWAN'),
(2, 2, 'UA Cerrado Norte', 'Rodovia BR-163, km 780', 'Sorriso', 'MT', 3, 'LoRaWAN'),
(3, 3, 'UA Vale Verde I', 'Rodovia RS-135, km 22', 'Passo Fundo', 'RS', 2, '4G'),
(4, 4, 'Fazenda Santa Marta', 'Rodovia PR-180, km 12', 'Campo Mourão', 'PR', 1, '4G'),
(5, 5, 'UA Coamo Campo Mourão', 'Av. Presidente Kennedy, 1200', 'Campo Mourão', 'PR', 2, '4G');

-- ====================================
-- PROPRIEDADES_GRAOS 
-- ====================================
INSERT INTO propriedades_graos (id_propriedade_grao, fk_propriedades, fk_graos) VALUES
(1, 1, 1), 
(2, 1, 2),
(3, 2, 1), 
(4, 2, 2),
(5, 2, 4),
(6, 3, 1),
(7, 3, 3),
(8, 4, 2),
(9, 5, 1), 
(10, 5, 3);

-- ===================================
-- SILOS
-- ===================================
INSERT INTO silo (id_silo, fk_propriedades, fk_graos, nome_silo, altura_m, diametro_m, altura_cone_m, capacidade_max_ton, status, motivo_inoperante) VALUES
(1, 1, 1, 'Silo 01', 10.00, 6.00, 0.00, 300.00, 'Ativo', ''),
(2, 1, 2, 'Silo 02', 12.00, 7.00, 1.50, 400.00, 'Ativo', ''),
(3, 2, 1, 'Silo 01', 11.00, 6.50, 0.00, 350.00, 'Ativo', ''),
(4, 2, 2, 'Silo 02', 12.00, 7.00, 0.00, 400.00, 'Manutencao', 'Limpeza'),
(5, 2, 4, 'Silo 03', 13.00, 7.50, 2.00, 480.00, 'Ativo', ''),
(6, 3, 1, 'Silo 01', 10.00, 6.00, 0.00, 300.00, 'Ativo', ''),
(7, 3, 3, 'Silo 02', 9.00, 5.50, 0.00, 250.00, 'Inativo', ''),
(8, 4, 2, 'Silo 01', 12.00, 7.00, 0.00, 400.00, 'Ativo', ''),
(9, 5, 1, 'Silo 01', 14.00, 8.00, 2.50, 550.00, 'Ativo', ''),
(10, 5, 3, 'Silo 02', 10.00, 6.00, 0.00, 300.00, 'Ativo', '');

-- ===================================
-- LEITURAS_SENSOR
-- ===================================
INSERT INTO leituras_sensor (id_leitura, fk_silos, distancia_lida_m, volume_calculado_m3, nivel_ocupacao, data_hora) VALUES
(1, 1, 3.20, 197.90, 'Alto', '2026-09-01 08:00:00'),
(2, 1, 3.10, 200.75, 'Alto', '2026-09-02 08:00:00'),
(3, 2, 4.00, 320.10, 'Medio', '2026-09-01 08:00:00'),
(4, 3, 2.80, 260.40, 'Alto', '2026-09-01 08:00:00'),
(5, 5, 3.50, 290.00, 'Medio', '2026-09-02 08:00:00'),
(6, 6, 5.00, 150.30, 'Baixo', '2026-09-01 08:00:00'),
(7, 8, 1.20, 380.60, 'Ultrapassado', '2026-09-02 08:00:00'),
(8, 9, 2.00, 480.90, 'Alto', '2026-09-01 08:00:00'),
(9, 9, 1.80, 500.10, 'Ultrapassado', '2026-09-03 08:00:00'),
(10, 10, 6.50, 90.20, 'Baixo', '2026-09-02 08:00:00');

-- ===================================
-- ALERTAS
-- ===================================
INSERT INTO alertas (id_alerta, titulo, mensagem, notificacao_nivel) VALUES
(1, 'Alerta Alto', 'O nível de ocupação atingiu patamar elevado.', 'Atenção'),
(2, 'Alerta Ultrapassado', 'O nível de ocupação ultrapassou o limite seguro. Verifique a capacidade!', 'Crítico');

CREATE OR REPLACE VIEW vw_leituras_silo AS
SELECT
    l.id_leitura,
    l.fk_silos,
    l.distancia_lida_m AS distancia_cm,
    s.altura_m,
    ROUND(LEAST(GREATEST((s.altura_m - (l.distancia_lida_m / 100)) / s.altura_m * 100, 0), 100), 1) AS porcentagem,
    ROUND(s.capacidade_max_ton * LEAST(GREATEST((s.altura_m - (l.distancia_lida_m / 100)) / s.altura_m, 0), 1), 1) AS armazenado_ton,
    CASE
        WHEN (s.altura_m - (l.distancia_lida_m / 100)) / s.altura_m * 100 >= 90 THEN 'Ultrapassado'
        WHEN (s.altura_m - (l.distancia_lida_m / 100)) / s.altura_m * 100 >= 72 THEN 'Alto'
        WHEN (s.altura_m - (l.distancia_lida_m / 100)) / s.altura_m * 100 >= 50 THEN 'Medio'
        ELSE 'Baixo'
    END AS nivel_calculado,
    l.data_hora,
    DATE_FORMAT(l.data_hora, '%H:%i:%s') AS momento_grafico
FROM leituras_sensor AS l
    JOIN silo AS s ON l.fk_silos = s.id_silo;

-- -----------------------------------
-- VIEW: silos de cada empresa com a ÚLTIMA leitura (usada nas duas dashboards)
-- -----------------------------------
CREATE OR REPLACE VIEW vw_silos_empresa AS
SELECT
    s.id_silo,
    s.nome_silo,
    g.nome_grao,
    s.capacidade_max_ton,
    s.status,
    s.motivo_inoperante,
    p.id_propriedade,
    p.nome_propriedade,
    p.fk_empresas,
    IFNULL(v.porcentagem, 0) AS porcentagem,
    IFNULL(v.armazenado_ton, 0) AS armazenado_ton,
    v.data_hora AS data_leitura,
    DATE_FORMAT(v.data_hora, '%d/%m/%Y às %H:%i') AS ultima_leitura,
    DATE_FORMAT(v.data_hora, '%H:%i') AS hora_leitura
FROM silo AS s
    JOIN graos AS g ON s.fk_graos = g.id_grao
    JOIN propriedades AS p ON s.fk_propriedades = p.id_propriedade
    LEFT JOIN vw_leituras_silo AS v
        ON v.id_leitura = (SELECT MAX(id_leitura) FROM leituras_sensor WHERE fk_silos = s.id_silo);

-- -----------------------------------
-- VIEW: média, mínima e máxima da ocupação por silo (métricas da Sprint 3)
-- -----------------------------------
CREATE OR REPLACE VIEW vw_metricas_silo AS
SELECT
    fk_silos,
    COUNT(*) AS qtd_leituras,
    ROUND(AVG(porcentagem), 1) AS media_ocupacao,
    MIN(porcentagem) AS minima_ocupacao,
    MAX(porcentagem) AS maxima_ocupacao
FROM vw_leituras_silo
GROUP BY fk_silos;


-- =====================================
-- SILOS_ALERTAS
-- =====================================
INSERT INTO silos_alertas (fk_silos, fk_alertas, fk_leituras_sensor, status_alertas) VALUES
(1, 1, NULL, NULL),
(2, 2, 7, NULL),
(1, 2, NULL, NULL);

-- Consultas

-- 1) Empresas CNPJ, ordenadas por nome
SELECT razao_social, cnpj, email_contato
FROM empresas
WHERE documento_cnpj = 'CNPJ'
ORDER BY razao_social ASC;

-- 2) Usuários com cargo Admin, nome e cargo concatenados
SELECT u.nome, u.cpf, u.fk_empresas, e.razao_social
FROM usuarios AS u JOIN empresas AS e ON u.fk_empresas = e.id_empresa
ORDER BY nome ASC;

-- 3) Propriedades com mais de 1 silo, tratando conectividade ausente com IFNULL
SELECT nome_propriedade, cidade, uf, qtd_silo, IFNULL(tipo_conectividade, 'Não informado') AS conectividade
FROM propriedades
WHERE qtd_silo > 1
ORDER BY qtd_silo DESC;

-- 4) Silos por status, mostrando os que não estão ativos
SELECT nome_silo, status, capacidade_max_ton
FROM silo
WHERE status != 'Ativo'
ORDER BY status ASC;

-- 5) Silos com fundo cônico (altura_cone_m > 0)
SELECT nome_silo, altura_m, altura_cone_m, capacidade_max_ton
FROM silo
WHERE altura_cone_m > 0
ORDER BY altura_cone_m DESC;

-- 6) Leituras classificadas como críticas (Alto ou Ultrapassado)
SELECT fk_silos, nivel_ocupacao, distancia_lida_m, data_hora
FROM leituras_sensor
WHERE nivel_ocupacao IN ('Alto', 'Ultrapassado')
ORDER BY data_hora DESC;

-- 7) Cotações do grão de código 1
SELECT data_cotacao, preco_saca
FROM cotacoes_mercado
WHERE fk_graos = 1
ORDER BY data_cotacao ASC;

-- 8) Propriedades cujo nome contém "Fazenda"
SELECT nome_propriedade, cidade, uf
FROM propriedades
WHERE nome_propriedade LIKE 'Fazenda%'
ORDER BY nome_propriedade ASC;


-- SELECT PARA OS SILOS ATIVOS E EM MANUTENÇÃO
CREATE VIEW silos_manutencao AS
SELECT nome_silo, status, capacidade_max_ton
FROM silo
WHERE status != 'Ativo'
ORDER BY status ASC;