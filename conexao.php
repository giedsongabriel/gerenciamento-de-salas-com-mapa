<?php

$host = "localhost";
$user = "root";
$pass = "";
$db = "sistema_mapa";

$conn = mysqli_connect($host,$user,$pass,$db);

if(!$conn){
    die("Erro na conexão");
}

try {
    $pdo = new PDO("mysql:host=$host;dbname=$banco;charset=utf8", $usuario, $senha);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die(json_encode(["sucesso" => false, "erro" => "Erro na conexão: " . $e->getMessage()]));
}