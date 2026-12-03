<?php

session_start();

include "conexao.php";


$email = $_POST['email'];
$senha = $_POST['senha'];



$sql = "SELECT * FROM usuarios 
WHERE email='$email'";


$resultado = $conn->query($sql);



if($resultado->num_rows > 0){


    $usuario = $resultado->fetch_assoc();



    if($senha == $usuario['senha']){


        $_SESSION['id_usuario'] = $usuario['id_usuario'];
        $_SESSION['nome'] = $usuario['nome'];
        $_SESSION['tipo'] = $usuario['tipo'];



        if($usuario['tipo'] == "adm"){

            header("Location: adm/index.php");

        }


        elseif($usuario['tipo'] == "professor"){

            header("Location: professor/index.php");

        }


        elseif($usuario['tipo'] == "aluno"){

            header("Location: aluno/index.php");

        }



    }else{

        echo "Senha incorreta";

    }



}else{

    echo "Usuário não encontrado";

}


?>