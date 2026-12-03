CREATE DATABASE IF NOT EXISTS sistema_mapa;
USE sistema_mapa;

CREATE TABLE IF NOT EXISTS salas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao_limpa TEXT,
    descricao_formatada TEXT,
    cantos_json TEXT NOT NULL, 
    y_foco INT NOT NULL,
    x_foco INT NOT NULL,
    tamanho_x INT NOT NULL,
    tamanho_y INT NOT NULL,
    hora_abertura TIME NOT NULL DEFAULT '08:00:00',
    hora_fechamento TIME NOT NULL DEFAULT '18:00:00',
);

CREATE TABLE IF NOT EXISTS reservas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sala_id INT NOT NULL,
    nome_usuario VARCHAR(255) NOT NULL,
    data_reserva DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fim TIME NOT NULL,
    FOREIGN KEY (sala_id) REFERENCES salas(id) ON DELETE CASCADE
);