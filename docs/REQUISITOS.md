# Pedido autorizado em 28/11/2026

Jogo original inspirado em Dixit, entregue completo em GitHub Pages, repo privado. Até 10 jogadores com celular individual, sem instalação/cadastro. Sala por código/link/QR. Organizador também joga; central opcional, ativada por item discreto, sem consumir vaga. Sem central, experiência integral e botão para vista superior do tabuleiro a qualquer momento.

Seis cartas por jogador (mínimo proposto 3 participantes, adaptação própria de 3 jogadores com duas cartas dos não narradores e sete em mão). Narrador fornece pista e carta; demais escolhem carta(s) e votam secretamente. Cartas numeradas aleatoriamente de 1 a X por rodada e ordem igual em todos os aparelhos. Não votar na própria carta; narrador não vota.

Após todos votarem, todos passam à vista do tabuleiro: destaque da carta correta por alguns segundos; depois grupos de jogadores avançam casa a casa com legenda de nome, quantidade e motivo. Cor única por peão. Tabuleiro como asset único; peões e cartas são objetos posicionados por coordenadas. Cartas em volta do tabuleiro na central. Mão e cartas da rodada navegáveis por setas/deslizes; gesto para cima envia a carta, com instrução e alternativa por botão. Votação por seleção/confirmar.

Pontuação: alguns acertam, narrador e quem acertou +3; todos/ninguém acertam, narrador 0 e outros +2; cada voto na carta de alguém +1 ao dono (exceto narrador). Fim ao atingir 30 ao final da rodada, empate compartilhado. Baralho finito, descarte reembaralhado somente quando necessário, nunca duplicar cartas que ainda estão em mãos/mesa.

Arte: 120 cartas externas (`carta-001.webp` etc., 2:3), sem geração durante partidas. Visual próprio consistente e temas variados com motivos que se cruzam. Importador e manifest desacoplados do motor. Enquanto não entregues, baralho provisório identificado. Tabuleiro e peões podem ser gerados agora.

Pareamento: garantir um caminho por relay que não dependa de conexão direta entre aparelhos, negociação ICE ou isolamento da rede local. Não alterar outros projetos.

Código modular; reconexão, recarga do organizador e clientes, validação autoritativa, mensagens idempotentes. Sem dados/tokens de produção. Testar motor/pontuação/privacidade/baralho e navegador com até 10 jogadores, central/sem central, toques, retomada e publicação.

Antes de implementar: criar script no servidor para retomar esta sessão após limite de 5 horas, com trava antissimultaneidade, leitura do progresso e interrupção ao concluir. Dono não supervisionará e pediu que não se façam perguntas.
