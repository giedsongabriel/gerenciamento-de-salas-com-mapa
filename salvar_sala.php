<?php
header('Content-Type: application/json');
require_once 'conexao.php';

// Certifica-se de receber os dados em formato JSON vindos do Javascript
$dados = json_decode(file_get_contents('php://input'), true);

if (!$dados) {
    echo json_encode(["sucesso" => false, "erro" => "Dados inválidos recebidos pelo servidor."]);
    exit;
}

$nome = trim($dados['nome']);
$descricao_limpa = trim($dados['descricao_limpa']);
$descricao_formatada = trim($dados['descricao_formatada']);
$y_foco = intval($dados['y_foco']);
$x_foco = intval($dados['x_foco']);
$tamanho_x = intval($dados['tamanho_x']);
$tamanho_y = intval($dados['tamanho_y']);
$hora_abertura = $dados['hora_abertura'];
$hora_fechamento = $dados['hora_fechamento'];

// Convertemos a array de cantos de volta para uma string JSON para guardar em uma coluna de texto
$cantos_json = json_encode($dados['cantos']);

if (empty($nome)) {
    echo json_encode(["sucesso" => false, "erro" => "O nome da sala é obrigatório."]);
    exit;
}

try {
    $sql = "INSERT INTO salas 
            (nome, descricao_limpa, descricao_formatada, cantos_json, y_foco, x_foco, tamanho_x, tamanho_y, hora_abertura, hora_fechamento) 
            VALUES 
            (:nome, :desc_limpa, :desc_form, :cantos, :y, :x, :tx, :ty, :ini, :fim)";
            
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':nome' => $nome,
        ':desc_limpa' => $descricao_limpa,
        ':desc_form' => $descricao_formatada,
        ':cantos' => $cantos_json,
        ':y' => $y_foco,
        ':x' => $x_foco,
        ':tx' => $tamanho_x,
        ':ty' => $tamanho_y,
        ':ini' => $hora_abertura,
        ':fim' => $hora_fechamento
    ]);

    // Retorna o ID da sala recém criada no banco para o Javascript usar se precisar
    echo json_encode(["sucesso" => true, "id" => $pdo->lastInsertId()]);

} catch (PDOException $e) {
    echo json_encode(["sucesso" => false, "erro" => "Erro ao salvar no banco: " . $e->getMessage()]);
}
?>