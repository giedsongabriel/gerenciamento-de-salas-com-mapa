        //variaveis importantes pro funcionamento dos polignos sempre manter aqui
        var salaSendoEditada = null;
        var listaDeSalas = [];
        var poligonoPreview = null;
        
        
        // 1. Configura o Leaflet para usar o modo de desenho simples (Eixos X e Y)
        var map = L.map('map', {
            crs: L.CRS.Simple,
            minZoom: -2,  // Permite afastar o zoom um pouco para ver o IF inteiro
            maxZoom: 2,   // Limite máximo de aproximação
            attributionControl: false
        });

        // 2. Define o tamanho da área de desenho do mapa [Altura (Y), Largura (X)]
        // O valor [1000, 1000] cria um plano cartesiano quadrado para você posicionar as salas
        var limitesMapa = [[0, 0], [1000, 1000]];

        // 3. Carrega a sua imagem da escola de forma esticada dentro dos limites definidos acima
        var minhaEscola = L.imageOverlay('IF.jpeg', limitesMapa).addTo(map);

        // 4. Trava o mapa e a navegação apenas nas extremidades da sua imagem
        map.fitBounds(limitesMapa);
        map.setMaxBounds(limitesMapa);

        var popupClique = L.popup();
        
        // esconder texto com o zoom
        map.on('zoomend', function() {
        var zoomAtual = map.getZoom();
        var tooltips = document.querySelectorAll('.texto-sala');
        
        tooltips.forEach(function(tooltip) {
            // Se o zoom for menor que -1 (muito longe), esconde o texto para não poluir
            if (zoomAtual < -1 ) {
                tooltip.style.display = 'none';
            } else {
                tooltip.style.display = 'block';
            }
        });
    });

        // Ativa o escutador de cliques no mapa
        map.on('click', exibirSala);
        /* 
        // Sala na parte de cima centralizada
        L.marker([800, 450]).addTo(map)
            .bindPopup("<b>Biblioteca / Setor Pedagógico</b>");
        var salaSecretaria = L.marker([420, 157]).addTo(map)
        .bindPopup("<b>Secretaria do IF</b><br>Horário: 08h às 18h.");
        */

        function reset(){
            map.setView([500, 500], -2);
            var divConteudo = document.getElementById('conteudo-sala');
            divConteudo.innerHTML = '<p style="color: #777;">Clique em um botão acima ou em um ponto no mapa para ver os detalhes da sala aqui.</p>'
            document.getElementById('mensagem-selecione-editar').style.display = 'block';
            document.getElementById('formulario-edicao').style.display = 'none';
        }

        function irParaSala(y, x, nomedasala, infosala) {
            
            map.setView([y, x], 1.2);
            
            var divConteudo = document.getElementById('conteudo-sala');

          

           divConteudo.innerHTML = `
        <h2 style="color: #2c3e50; margin-top: 0;">${nomedasala}</h2>
        <p style="background: #fff; padding: 10px; border-radius: 5px; border: 1px solid #ddd;">
            
            ${infosala}
        </p>
        
        <!-- LISTA DE HORÁRIOS JÁ RESERVADOS -->
        <div style="margin-top: 15px; margin-bottom: 15px;">
            <h4 style="margin: 0 0 8px 0; color: #2c3e50;">Horários já reservados:</h4>
            <div id="lista-agendados" style="max-height: 120px; overflow-y: auto; background: #fff; border: 1px solid #ddd; border-radius: 5px; padding: 8px; font-size: 13px;">
                <!-- Preenchido dinamicamente -->
            </div>
        </div>
        
        <!-- SEU FORMULÁRIO ATUALIZADO -->
        <div style="background: #eef2f3; padding: 15px; border-radius: 8px; border: 1px solid #d1d8e0; margin-top: 15px;">
            <h4 style="margin: 0 0 10px 0; color: #4b6584;">Reservar este espaço:</h4>
            
            <input type="hidden" id="sala-reserva" value="${nomedasala}">
            
            <label style="display:block; font-size:12px; margin-bottom:4px;">Seu Nome:</label>
            <input type="text" id="nome-usuario" placeholder="Digite seu nome" style="width: stretch; padding:6px; margin-bottom:10px; border:1px solid #ccc; border-radius:4px;">
            
            <label style="display:block; font-size:12px; margin-bottom:4px;">Data:</label>
            <input type="date" id="data-reserva" style="width: stretch; padding:6px; margin-bottom:10px; border:1px solid #ccc; border-radius:4px;">
            
            <label style="display:block; font-size:12px; margin-bottom:4px;">Horário de inicio:</label>
            <input type="time" id="hora-reserva-ini" style="width: stretch; padding:6px; margin-bottom:15px; border:1px solid #ccc; border-radius:4px;">
            
            <label style="display:block; font-size:12px; margin-bottom:4px;">Horário de Termino:</label>
            <input type="time" id="hora-reserva-fim" style="width: stretch; padding:6px; margin-bottom:15px; border:1px solid #ccc; border-radius:4px;">
            
            <button onclick="confirmarAgendamento()" style="width: stretch; padding:10px; background:#198754; color:white; border:none; border-radius:4px; font-weight:bold; cursor:pointer;">
                Confirmar Reserva
            </button>
        </div>
        `;
        atualizarListaReservas(nomedasala);
        configurarLimitesCalendario();
        }
        
        function atualizarListaReservas(sala) {
            var listaDiv = document.getElementById('lista-agendados');
            var todasReservas = JSON.parse(localStorage.getItem('reservas_if')) || [];
    
            var reservasDaSala = todasReservas.filter(function(r) {
                return r.sala === sala;
            });

            if (reservasDaSala.length === 0) {
                listaDiv.innerHTML = '<span style="color: #999; font-style: italic;">Nenhum horário reservado para esta sala.</span>';
                return;
            }

            // Ordena os horários por data e depois pela hora de início
            reservasDaSala.sort(function(a, b) {
                return a.data.localeCompare(b.data) || a.horaIni.localeCompare(b.horaIni);
            });

            var htmlLista = '<ul style="margin: 0; padding-left: 18px; line-height: 1.5; color:#333;">';
            reservasDaSala.forEach(function(r) {
                var dataFormatada = r.data.split('-').reverse().join('/');
                // Exibe na lista o intervalo completo: "DD/MM/AAAA de 14:00 às 16:00 - Nome"
                htmlLista += `<li><b>${dataFormatada}</b> (Das ${r.horaIni} às ${r.horaFim}) - <i>${r.nome}</i></li>`;
            });
            htmlLista += '</ul>';
            
            listaDiv.innerHTML = htmlLista;
        }

        function confirmarAgendamento() {
            var sala = document.getElementById('sala-reserva').value;
            var nome = document.getElementById('nome-usuario').value;
            var data = document.getElementById('data-reserva').value;
            var horaIni = document.getElementById('hora-reserva-ini').value;
            var horaFim = document.getElementById('hora-reserva-fim').value;
            

    // 1. Validação de campos vazios (Sua lógica original)
    if (!nome || !data || !horaIni || !horaFim) {
        alert("Por favor, preencha todos os campos para efetuar a reserva!");
        return;
    }

    // 2. Validação lógica de cronograma (Sua lógica original)
    if (horaFim <= horaIni) {
        alert("Erro: O horário de término deve ser maior do que o horário de início!");
        return;
    }
   
    // VALIDAÇÃO CONTRA O EXPEDIENTE DA SALA SELECIONADA
    if (salaSendoEditada) {
        // Pega as regras de horário cadastradas na sala (padrão 08:00 às 18:00 se não houver)
        var abertura = salaSendoEditada.dadosSala.horaAbertura || "08:00";
        var fechamento = salaSendoEditada.dadosSala.horaFechamento || "18:00";

        // Verifica se o início é muito cedo OU se o término passa da hora de fechar
        if (horaIni < abertura || horaFim > fechamento) {
            alert(`Erro no agendamento!\nEsta sala só funciona das ${abertura} às ${fechamento}.\nSua tentativa (${horaIni} às ${horaFim}) está fora do expediente.`);
            return; // Bloqueia e não deixa salvar no LocalStorage
        }
    }
    // ================================================================
    //reserva controladad e horarios sem se sobrepor
var todasReservas = JSON.parse(localStorage.getItem('reservas_if')) || [];

    // Filtra apenas as reservas que são para a MESMA sala e no MESMO dia
    var conflito = todasReservas.some(function(reservaExistente) {
        if (reservaExistente.sala === sala && reservaExistente.data === data) {
            // Regra matemática de colisão de intervalos:
            // O novo início é antes do fim de uma existente E o novo fim é depois do início dela?
            return (horaIni < reservaExistente.horaFim && horaFim > reservaExistente.horaIni);
        }
        return false;
    });

    if (conflito) {
        alert("Erro: Este horário já foi reservado por outra pessoa! Por favor, escolha outro período ou outro dia.");
        return; // Bloqueia o agendamento
    }
    // Salvando a nova reserva 
    var novaReserva = {
        sala: sala,
        nome: nome,
        data: data,
        horaIni: horaIni,
        horaFim: horaFim
    };

    var todasReservas = JSON.parse(localStorage.getItem('reservas_if')) || [];
    todasReservas.push(novaReserva);
    localStorage.setItem('reservas_if', JSON.stringify(todasReservas));

    alert("Reserva confirmada com sucesso!");

    // 4. Limpando os campos do formulário (Sua lógica original)
    document.getElementById('nome-usuario').value = "";
    document.getElementById('data-reserva').value = "";
    document.getElementById('hora-reserva-ini').value = "";
    document.getElementById('hora-reserva-fim').value = "";

    // 5. Atualiza a interface gráfica (Sua lógica original)
    atualizarListaReservas(sala);
}
        
        function configurarLimitesCalendario() {
            var inputData = document.getElementById('data-reserva'); // Usando a sua ID
            if (!inputData) return;

            var hoje = new Date();
            
            // Formata a data de hoje para o padrão do input (AAAA-MM-DD)
            var ano = hoje.getFullYear();
            var mes = String(hoje.getMonth() + 1).padStart(2, '0');
            var dia = String(hoje.getDate()).padStart(2, '0');
            var dataMinima = `${ano}-${mes}-${dia}`;

            // Calcula a data máxima (Daqui a 3 meses)
            var dataMaximaObjeto = new Date();
            dataMaximaObjeto.setMonth(dataMaximaObjeto.getMonth() + 3);
            
            var anoMax = dataMaximaObjeto.getFullYear();
            var mesMax = String(dataMaximaObjeto.getMonth() + 1).padStart(2, '0');
            var diaMax = String(dataMaximaObjeto.getDate()).padStart(2, '0');
            var dataMaxima = `${anoMax}-${mesMax}-${diaMax}`;

            // Aplica as travas no seu input
            inputData.min = dataMinima;
            inputData.max = dataMaxima;
        }

        //parte de polignos e gerenciamento
        function adicionarNovaSala(cantos, nome, descricao, yFoco, xFoco,tamanhoX, tamanhoY) {
    
            let novaSala = L.polygon(cantos, {
                color: 'black',        // Cor das linhas da parede
                weight: 1,             // Espessura da linha
                fillColor: 'grey',     // Cor interna da sala
                fillOpacity: 1.0       // O Leaflet aceita no máximo 1.0 para opacidade total
            }).addTo(map);

            novaSala.dadosSala = {
                nome: nome,
                descricao: descricao,
                yFoco: yFoco,
                xFoco: xFoco,
                tamanhoX: tamanhoX ,
                tamanhoY: tamanhoY
            };
            // 2. Adiciona o balãozinho (Popup) ao clicar na sala
            novaSala.bindPopup(`<b>${nome}</b>`);

            novaSala.bindTooltip(nome, {
            permanent: true,   // Garante que o texto fique sempre visível, sem precisar passar o mouse
            direction: 'center', // Centraliza o texto no meio do polígono
            className: 'texto-sala' // Classe CSS para podermos estilizar o texto depois
        }).openTooltip();

            // 3. Ativa o evento de clique para abrir o seu painel de reservas lateral
            novaSala.on('click', function(e) {
                L.DomEvent.stopPropagation(e);
                irParaSala(yFoco, xFoco, nome, descricao);
                carregarSalaParaEdicao(novaSala);
            });

                //adiciona os botoes na lista ao lado
                var containerBotoes = document.getElementById('botoes-salas-container');
                
                // Se por acaso não achar pelo estilo, criamos uma ID para garantir 
                if (!containerBotoes) {
                    containerBotoes = document.getElementById('botoes-salas-container');
                }

                if (containerBotoes) {
                    var avisoVazio = document.getElementById('aviso-vazio');
                    if (avisoVazio) {
                        avisoVazio.remove(); // Remove o texto "Nenhuma sala criada..."
                    }
                    // 2. Cria o elemento do botão
                    var novoBotao = document.createElement('button');
                    novoBotao.innerText = nome; // Define o nome digitado como texto do botão
                    novaSala.botaoMenu = novoBotao;

                    // 3. Configura a ação de clique do botão (Botão -> Mapa/Painel)
                    novoBotao.onclick = function() {
                        // Quando clicar no botão, ele dá o zoom na sala e abre os detalhes dela
                        map.fitBounds(novaSala.getBounds());
                        irParaSala(yFoco, xFoco, nome, descricao);
                        carregarSalaParaEdicao(novaSala);
                    };

                    // 4. Adiciona o botão criado dentro da lista lateral
                    containerBotoes.appendChild(novoBotao);
                }

                novoBotao.className = 'botao-customizado';

            listaDeSalas.push(novaSala);
            // Opcional: retorna o objeto da sala caso precise interagir com ele depois
            return novaSala;
        }
        
        function exibirSala(e) {
            var latlng = e.latlng;
            var y = Math.round(latlng.lat); // Centro do clique (Y)
            var x = Math.round(latlng.lng); // Centro do clique (X)
            
            // Pega os dados do formulário lateral
            var nome = document.getElementById('nome-sala').value;
            var descricao = document.getElementById('nova-info-sala').value || "Sem descrição disponível.";
            var tamanhoSelecionadoX = document.getElementById('novo-tamanho-x').value;
            var tamanhoSelecionadoY = document.getElementById('novo-tamanho-y').value;
            
            var horaAbertura = document.getElementById('hora-reserva-ini').value || "08:00";
            var horaFechamento = document.getElementById('hora-reserva-fim').value || "18:00";
            
            // Se o usuário digitou um nome, significa que ele quer criar uma sala onde clicou
            if (nome.trim() !== "") {
                let TamanhoX = parseInt(tamanhoSelecionadoX) || 20; 
                let TamanhoY = parseInt(tamanhoSelecionadoY) || 20;

                // Calcula os 4 cantos usando o clique como o CENTRO da sala
                let cantosCalculados = [
                    [y + TamanhoY, x - TamanhoX], // Superior Esquerdo
                    [y + TamanhoY, x + TamanhoX], // Superior Direito
                    [y - TamanhoY, x + TamanhoX], // Inferior Direito
                    [y - TamanhoY, x - TamanhoX]  // Inferior Esquerdo
                ];
                // --- SISTEMA DE ANTICOLISÃO  ---
                // Cria um limite geométrico temporário para testar a área
                let limitesNovoPoligono = L.polygon(cantosCalculados).getBounds();
                let houveColisao = false;

                // Percorre todas as salas já criadas e verifica se cruzam com o novo local
                for (let i = 0; i < listaDeSalas.length; i++) {
                    let limitesSalaExistente = listaDeSalas[i].getBounds();
                    
                    // Se as áreas se sobrepuserem (interseção)
                    if (limitesNovoPoligono.intersects(limitesSalaExistente)) {
                        houveColisao = true;
                        break; // Para o laço imediatamente
                    }
                }

                if (houveColisao) {
                    alert("Erro: Você não pode criar uma sala por cima de outra já existente!");
                    return; // Interrompe a função e NÃO cria o polígono
                }

                // Chama a função para desenhar a sala no mapa em tempo real
               
                if (horaFechamento <= horaAbertura) {
                    alert("Erro: O horário de fechamento da sala deve ser maior que o de abertura!");
                    return;
                }

                var descricaoFormatada = `<b>Funcionamento:</b> das ${horaAbertura} às ${horaFechamento}<br><br>${descricao}`;

                let salaCriada = adicionarNovaSala(cantosCalculados, nome, descricaoFormatada, y, x, TamanhoX, TamanhoY);
                salaCriada.dadosSala.horaAbertura = horaAbertura;
                salaCriada.dadosSala.horaFechamento = horaFechamento;
                salaCriada.dadosSala.descricaoLimpa = descricao;
                salaSendoEditada = salaCriada;

                removerPreview();

                // Limpa o formulário após criar para ele poder criar outras salas
                document.getElementById('nome-sala').value = "";
                document.getElementById('nova-info-sala').value = "";
                document.getElementById('novo-tamanho-x').value = "";
                document.getElementById('novo-tamanho-y').value = "";
                document.getElementById('hora-reserva-ini').value = "08:00";
                document.getElementById('hora-reserva-fim').value = "18:00";
                
                alert(`Sala "${nome}" adicionada com sucesso!`);
            } else {
                // Se o formulário estiver vazio, mantém o comportamento padrão de apenas mostrar a coordenada
                popupClique
                    .setLatLng(latlng)
                    .setContent("Coordenada livre:<br><b>[" + y + ", " + x + "]</b><br><small>Preencha o formulário ao lado para criar uma sala aqui.</small>")
                    .openOn(map);
            }
        }
        
        
        // Atualiza a posição do polígono com base no movimento do mouse
        map.on('mousemove', function(e) {
            var latlng = e.latlng;
            var y = Math.round(latlng.lat);
            var x = Math.round(latlng.lng);

            // Pega o nome e tamanhos atuais do formulário
            var nome = document.getElementById('nome-sala').value;
            var tamanhoSelecionadoX = document.getElementById('novo-tamanho-x').value;
            var tamanhoSelecionadoY = document.getElementById('novo-tamanho-y').value;

            // SÓ MOSTRA A PRÉ-VISUALIZAÇÃO SE O USUÁRIO JÁ DIGITOU UM NOME PARA A SALA
            if (nome.trim() !== "") {
                let TamanhoX = parseInt(tamanhoSelecionadoX) || 20; 
                let TamanhoY = parseInt(tamanhoSelecionadoY) || 20;

                // Calcula os 4 cantos usando o clique como o CENTRO da sala
                let cantosPreview = [
                    [y + TamanhoY, x - TamanhoX], // Superior Esquerdo
                    [y + TamanhoY, x + TamanhoX], // Superior Direito
                    [y - TamanhoY, x + TamanhoX], // Inferior Direito
                    [y - TamanhoY, x - TamanhoX]  // Inferior Esquerdo
                ];

                // Se o polígono de preview ainda não existe, cria ele no mapa
                if (!poligonoPreview) {
                    poligonoPreview = L.polygon(cantosPreview, {
                        color: '#20bf6b',      // Borda verde para indicar posicionamento
                        weight: 2,
                        dashArray: '5, 5',     // Linha tracejada estilosa estilo "construção"
                        fillColor: '#20bf6b',
                        fillOpacity: 0.3,      // Bem transparente para conseguir ver o fundo
                        interactive: false     // Importante: desativa interações para não travar o clique no mapa
                    }).addTo(map);
                } else {
                    // Se já existe, apenas atualiza os cantos dele em tempo real
                    poligonoPreview.setLatLngs(cantosPreview);
                }
            } else {
                // Se o usuário apagou o nome da sala, remove o preview da tela
                removerPreview();
            }
        });

        // Remove o preview se o mouse sair da área do mapa
        map.on('mouseout', function() {
            removerPreview();
        });

        // Função auxiliar para limpar o preview com segurança
        function removerPreview() {
            if (poligonoPreview) {
                map.removeLayer(poligonoPreview);
                poligonoPreview = null;
            }
        }

        
        function carregarSalaParaEdicao(poligonoSala) {
            salaSendoEditada = poligonoSala; // Salva a referência global da sala atual

            // Mostra o formulário e esconde a mensagem de aviso
            document.getElementById('mensagem-selecione-editar').style.display = 'none';
            document.getElementById('formulario-edicao').style.display = 'block';

            // Joga os valores atuais nos inputs de edição
            document.getElementById('editar-nome-sala').value = poligonoSala.dadosSala.nome;
            
            document.getElementById('editar-info-sala').value = poligonoSala.dadosSala.descricaoLimpa || "";
            document.getElementById('editar-hora-abertura').value = poligonoSala.dadosSala.horaAbertura || "08:00";
            document.getElementById('editar-hora-fechamento').value = poligonoSala.dadosSala.horaFechamento || "18:00";
            
            document.getElementById('editar-tamanho-x').value = poligonoSala.dadosSala.tamanhoX;
            document.getElementById('editar-tamanho-y').value = poligonoSala.dadosSala.tamanhoY;
        }

        //Aplica as alterações geométricas e textuais no mapa
        function salvarEdicaoSala() {
                if (!salaSendoEditada) return;

                var novoNome = document.getElementById('editar-nome-sala').value;
                var textoInfo = document.getElementById('editar-info-sala').value;
                var novoX = parseInt(document.getElementById('editar-tamanho-x').value) || 20;
                var novoY = parseInt(document.getElementById('editar-tamanho-y').value) || 20;
                
                var horaAbertura = document.getElementById('editar-hora-abertura').value || "08:00";
                var horaFechamento = document.getElementById('editar-hora-fechamento').value || "18:00";

                if (novoNome.trim() === "") {
                    alert("O nome da sala não pode ficar vazio!");
                    return;
                }

                // CORREÇÃO: Validação para impedir horários invertidos na edição
                if (horaFechamento <= horaAbertura) {
                    alert("Erro: O horário de fechamento deve ser maior que o horário de abertura!");
                    return;
                }

                var novaDescExibicao = `<b>Funcionamento:</b> das ${horaAbertura} às ${horaFechamento}<br><br>${textoInfo}`;

                var y = salaSendoEditada.dadosSala.yFoco;
                var x = salaSendoEditada.dadosSala.xFoco;

                let novosCantos = [
                    [y + novoY, x - novoX],
                    [y + novoY, x + novoX],
                    [y - novoY, x + novoX],
                    [y - novoY, x - novoX]
                ];

                salaSendoEditada.setLatLngs(novosCantos);

                salaSendoEditada.dadosSala.nome = novoNome;
                salaSendoEditada.dadosSala.descricao = novaDescExibicao; 
                salaSendoEditada.dadosSala.descricaoLimpa = textoInfo;  // Mantém salvo o texto puro
                salaSendoEditada.dadosSala.tamanhoX = novoX;
                salaSendoEditada.dadosSala.tamanhoY = novoY;
                salaSendoEditada.dadosSala.horaAbertura = horaAbertura;
                salaSendoEditada.dadosSala.horaFechamento = horaFechamento;

                salaSendoEditada.setPopupContent(`<b>${novoNome}</b>`);
                salaSendoEditada.setTooltipContent(novoNome);

                if (salaSendoEditada.botaoMenu) {
                    salaSendoEditada.botaoMenu.innerText = novoNome;
                }

                irParaSala(y, x, novoNome, novaDescExibicao);

                alert("Sala atualizada com sucesso!");
            }
        
        function apagarSala(){
            if (!salaSendoEditada) {
                alert("Nenhuma sala selecionada para exclusão.");
                return;
            }

            // 2. Pede uma confirmação do usuário para evitar cliques acidentais
            var nomeSala = salaSendoEditada.dadosSala.nome;
            var confirmar = confirm(`Tem certeza que deseja apagar a sala "${nomeSala}" permanentemente?`);
            
            if (confirmar) {
                // 3. Remove a sala (polígono) do mapa do Leaflet
                map.removeLayer(salaSendoEditada);

                // 4. Remove o botão correspondente no menu lateral
                if (salaSendoEditada.botaoMenu) {
                    salaSendoEditada.botaoMenu.remove();
                }

                // 5. Remove a sala do seu array global de controle (listaDeSalas)
                var index = listaDeSalas.indexOf(salaSendoEditada);
                if (index > -1) {
                    listaDeSalas.splice(index, 1);
                }

                // 6. Reseta o painel de edição para o estado inicial (vazio)
                salaSendoEditada = null; // Limpa a referência global
                document.getElementById('formulario-edicao').style.display = 'none';
                document.getElementById('mensagem-selecione-editar').style.display = 'block';

                // 7. Opcional: Se a lista lateral ficou totalmente vazia, exibe novamente o aviso inicial
                var containerBotoes = document.getElementById('botoes-salas-container');
                // Verifica se não há nenhum elemento do tipo 'button' lá dentro
                if (containerBotoes && containerBotoes.getElementsByTagName('button').length === 0) {
                    // Se já não houver o parágrafo de aviso, nós o recriamos
                    if (!document.getElementById('aviso-vazio')) {
                        var pAviso = document.createElement('p');
                        pAviso.id = 'aviso-vazio';
                        pAviso.innerText = 'Nenhuma sala criada. Clique no mapa para começar!';
                        pAviso.style.cssText = 'color: #777; font-style: italic; font-size: 14px; margin: 5px 0; text-align: center;';
                        containerBotoes.appendChild(pAviso);
                    }
                }
                reset();
                alert(`Sala "${nomeSala}" removida com sucesso!`);
            }
        }
        
         function editar(){
            var estadodeed = document.getElementById('editar-sala-container').style.display;
            
            if (estadodeed == "none"){
                document.getElementById('editar-sala-container').style.display = "flex";
                document.getElementById('formulario-edicao').style.display = "none";
    
                document.getElementById('nova-sala').style.display = "none";
            } else{
                document.getElementById('editar-sala-container').style.display = "none";
                document.getElementById('nova-sala').style.display = "flex";
            }
            reset();
        }

        function criar(){
            var estadodenova =  document.getElementById('nova-sala').style.display;
             if (estadodenova == "none"){ 
                
                document.getElementById('formulario-edicao').style.display = "flex";
                document.getElementById('editar-sala-container').style.display = "none";
                document.getElementById('nova-sala').style.display = "flex";
             }
             reset();
        }


        function gerensala(){
            document.getElementById('gerencia').style.display = "none";
            document.getElementById('salas').style.display = "block";
            
            setTimeout(function() {
                map.invalidateSize();
                reset(); 
                }, 50);
            }
    
        function gerenequi(){
            document.getElementById('gerencia').style.display = "none";
            document.getElementById('equipamentos').style.display = "flex";

        }

        function voltar(){
            document.getElementById('gerencia').style.display = "flex";
            document.getElementById('salas').style.display = "none";
            document.getElementById('equipamentos').style.display = "none";
        }


    /* exemplo de criação de poligno manual  
        let cantosDaSala = [
            [700, 200], // Canto Superior Esquerdo
            [700, 300], // Canto Superior Direito
            [600, 300], // Canto Inferior Direito
            [600, 200]  // Canto Inferior Esquerdo
        ];

        let novaSala = L.polygon(cantosDaSala, {
            color: 'black',         // Cor das linhas da parede
            weight: 1,            // Espessura da linha
            fillColor: 'grey', // Cor interna da sala
            fillOpacity: 1      // Opacidade do fundo
        }).addTo(map);

        novaSala.bindPopup("<b>Nova Sala de Reuniões</b>");

        novaSala.on('click', function(e) {
                L.DomEvent.stopPropagation(e);
        
                irParaSala(650, 250, "Sala de Reuniões", "descricao");
            });

        novaSala.bindTooltip("nova sala de reunioes", {
                permanent: true,   // Garante que o texto fique sempre visível, sem precisar passar o mouse
                direction: 'center', // Centraliza o texto no meio do polígono
                className: 'texto-sala' // Classe CSS para podermos estilizar o texto depois
            }).openTooltip();
       */
        