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
            
    
                // Calcula os 4 cantos usando o clique como o CENTRO da sala
                let cantosCalculados = [
                    [y + TamanhoY, x - TamanhoX], // Superior Esquerdo
                    [y + TamanhoY, x + TamanhoX], // Superior Direito
                    [y - TamanhoY, x + TamanhoX], // Inferior Direito
                    [y - TamanhoY, x - TamanhoX]  // Inferior Esquerdo
                ];            
        }
        

    /* exemplo de criação de poligno manual  */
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
       
        