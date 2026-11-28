# Continuidade — Entrelinhas

## Estado

**Entregue em 28/11/2026.** Jogo publicado e testado em https://viniciusrp64.github.io/entrelinhas/. Repositório **privado**: https://github.com/viniciusrp64/entrelinhas. Pedido integral em `REQUISITOS.md`.

PR #1 mergeada após CI verde (`46142895191`), main `a3d118211d0a0e1b72debcb1b0696c5ddb1741cc`. GitHub Pages publicado com sucesso pelo workflow `46143333574`; HTTP 200 e partida real pelo endereço publicado confirmados. Nenhum deploy/tag/restart de produção do servidor foi usado.

## Importação das cartas definitivas — 28/11/2026

- Dono enviou ZIP com 120 WebP e manifesto; manifesto avulso idêntico ao do ZIP. Arquivo original preservado fora do Git em `/home/rp/uploads/entrelinhas/cartas.zip/baralho-completo-120-cartas.zip`.
- Importação pelo script oficial, IDs 1–120 e descrições preservados; catálogo definitivo, sem geração de imagens em partidas. 30 testes/typecheck, verificação de assets e build locais passaram. Publicação pela PR desta alteração.

## Feedback de ritmo e participantes — implementação autorizada

- Destaque da carta verdadeira passa de 4,5 para 7,5 s; cada grupo de movimentos recebe mais 2 s. Apenas o organizador pode avançar, com validação também no motor.
- Narrador pode navegar/ampliar as cartas numeradas durante a votação sem votar ou receber votos antecipados.
- Organizador retira outros jogadores pelo menu com confirmação. Rodada não pontuada é cancelada sem pontos e a vez passa para a próxima pessoa; cartas vão para descarte, mãos são repostas (incluindo adaptação 4→3). Durante revelação aguarda animação terminar, mantém pontos já atribuídos e considera vitória dos remanescentes. Com menos de três, encerra sem vencedor e permite voltar ao lobby; organizador não pode retirar a si próprio. Jogador removido recebe tela explicativa e não recupera a mão antiga.
- 38 testes unitários/typecheck e build passaram. Navegador local: duas rodadas com 3 jogadores, narrador visualizando cartas sem voto, recarga dos dois lados, remoção com encerramento/retorno ao lobby passaram; zero erros JS ou payloads privados em texto aberto. CI `46199729669` e Pages `46200224813` verdes; publicado na PR #5, main `1e52269`. QR existente preservado.

## Recuperação de imagens e legibilidade — autorizado em 28/11/2026

- Carta definitiva com erro mantém o ID e mostra “A imagem não carregou.” + “Recarregar imagem”, sem trocar conteúdo. Estado compartilhado por ID, timeout de carregamento e recarga explícita; botões/gestos de envio e voto validam prontidão da imagem selecionada.
- Legenda com nomes até 100 caracteres na frase completa; acima disso, quantidade de jogadores. Destaque maior no celular, ampliável durante revelação sem pausar outros aparelhos. Tempos/pontuação preservados.
- Aviso de espera pelo organizador discreto, sem spinner após entrada, sem som/pop-up; some na recuperação. Não há transferência de host nesta etapa.
- Números de votos maiores e contrastantes na mesa, incluindo zero, sem expor nomes de votantes. Manual e arquitetura atualizados conforme necessário.
- 41 testes/typecheck e build passaram; navegador local com 3 jogadores/2 rodadas passou, incluindo falha real de rede na imagem, recarga mantendo ID, bloqueio de envio/voto, zoom durante revelação e restauração de ambos os lados. CI inclui ainda espera discreta pelo host e campanha com 10. Publicação por PR após CI verde.

## Decisões

### Manual completo — pedido de 28/11/2026

- Dono testou três pessoas e pediu explicar as regras, especialmente os dois envios, e publicar um manual para iniciantes na tela inicial e na sala de espera.
- Conferido no motor: três participantes usam sete cartas em mão; narrador envia uma e os outros enviam duas (mesa com cinco). De quatro a dez, todos usam seis cartas em mão e enviam uma (mesa com uma carta por pessoa). Cada não narrador tem só um voto em qualquer tamanho de grupo.
- `Rules.tsx` ampliado para manual de oito partes: objetivo, preparação, tabela de quantidades e justificativa da exceção, rodada, pontuação/bonus, exemplo completo de cinco pessoas, vitória/empates e dúvidas/controles/retomada. Índice com navegação, tabelas legíveis no celular e botão para voltar ao jogo.
- Manual compartilhado pela tela inicial, menu da partida e novo botão visível **Como jogar** na sala de espera, acessível ao organizador e aos convidados. Regras e motor preservados.
- Validação local: 30 testes/typecheck/build verdes; Chromium em 320 px abriu e navegou pelo manual sem transbordamento e preservou o nome do formulário. Organizador e convidado abriram/fecharam a ajuda no lobby, mantiveram os mesmos lugares e iniciaram duas rodadas com três pessoas; gestos/reconexão continuaram verdes. CI e publicação seguem a PR desta alteração.

- React + TypeScript + Vite; motor puro, projeções privadas e UI desacoplada.
- Pareamento por WebSocket TLS com dois relays independentes e criptografia no aplicativo; remove dependência de ICE/WebRTC/NAT do Pedravale. Serviços públicos são dependência externa, sem garantia contratual; conexão precisa ser exercitada no navegador.
- Cada cliente recebe somente sua mão/voto e a mesa pública. Organizador é autoridade e mantém snapshot local.
- Arte das cartas virá do dono; integrar importador e baralho provisório visual utilizável. Nunca alegar que as 120 artes finais já existem.

## Implementado e conferido

- Retomada habilitada em timer de usuário próprio, sem nova porta. Checagem em sessão ativa não disparou outro Codex.
- Motor puro: 3–10 pessoas (3 usa 7 cartas e 2 envios), pontuação oficial, grupos de animação com tempos absolutos, reposição/reciclagem e rematch.
- Rede MQTT por WebSocket TLS, canal AES-GCM/ECDH individual e projeções privadas, replay/idempotência e snapshot do organizador. Dois relays públicos de saída, EMQX e Mosquitto, conexão Node real confirmada nos dois. Eclipse testado e removido porque não respondeu.
- UI React modular com gesto lateral/para cima, QR/código, modo central sem vaga, tabuleiro/peões por coordenadas, revelação sincronizada, zoom, placar, som opcional e reconexão.
- Arte gerada original integrada: tabuleiro WebP 1024px e peão PNG 384px com alpha real. Cartas: 120 cenas simbólicas vetoriais de ensaio; importador para as artes finais do dono.
- `npm run check`: 30 testes verdes. Conservação das 120 cartas em 80 rodadas com 3 e com 10 participantes; privacidade/criptografia, pontuação e importação (lote parcial, formato inválido, duplicata sem escrita parcial) conferidas. Build/typecheck/assets e auditoria completa sem vulnerabilidades conhecidas.
- Chromium: 3 pessoas/2 rodadas sem central e 10 pessoas/14 rodadas com central até vitória e revanche. Recarga do celular e do organizador preservou lugares/mãos; um dos dois relays locais foi completamente desligado e as rodadas seguintes passaram pelo secundário. Zero erros JS, sem transbordamento horizontal, nenhum nome/mão/voto em texto aberto nos payloads observados. WebRTC explicitamente desativado em todos os contextos.
- Rede externa: 4 jogadores + central, 2 rodadas e restauração de ambos os lados, usando EMQX e Mosquitto reais via WSS; passou. Isso não é teste físico de Wi-Fi/4G nem comprova disponibilidade futura dos provedores.
- Revisão visual: central com placar lateral; votação, resultado e pódio conferidos pelo CI em 720p/1080p sem rolagem. Celulares 320/360/390, zoom, setas e gesto vertical conferidos. Baralho de ensaio permanece identificado.
- Corrigida a retomada: nova sessão do organizador exige reautenticação antes de liberar os controles; jogadas pendentes válidas são retransmitidas logo após sincronizar. Ações carregam rodada e fase, impedindo envio atrasado em outra etapa. Duas novas partidas locais e CI completo passaram após a correção.
- Endereço **publicado**: quatro jogadores e central, duas rodadas com WSS reais, recarga de celular e organizador e preservação dos lugares passaram, sem erros JS. Evidência local em `.test-out/publicado.log` e `.test-out/resultados.json` (não versionados; apenas dados fictícios de teste).

## Limites e arte externa

- O jogo usa as 120 ilustrações finais fornecidas pelo dono e publicadas na PR #4. Prompt, formato e importação em `ARTE.md`; não confundir o baralho provisório com a arte final.
- Relays públicos são dependência externa sem SLA; exigem internet. O aparelho organizador precisa manter o jogo aberto e pode retomar após recarga. Detalhes e configuração de broker próprio em `REDE.md`.
- Não foi realizado teste com celulares físicos em Wi-Fi/4G ou leitura a distância de uma TV. Os testes usam contextos independentes de navegador e WebRTC desativado; isso comprova o caminho WSS sem depender de conexão direta, sem atribuir causa física conclusiva à falha antiga do Pedravale.

## Próximo passo

As 120 artes finais foram recebidas e importadas. Publicação das cartas concluída na PR #4, main `0dda3dd`, CI `46154611992` e Pages `46154999444` verdes. As 120 imagens foram decodificadas no navegador público, sem erros JS. Não gerar imagens durante partidas, não retomar Pedravale nem outro projeto automaticamente.

## Automação

Thread original: `01a221ce-b5d9-7ca2-ac7f-0a1dcc034ff3`. Script dedicado em `/home/rp/servidor/bin/entrelinhas-retomar.py`. Só pode disparar quando há evidência de quota esgotada e sessão inativa, depois da hora de reset. Não é um agente paralelo durante o trabalho normal.

**Encerrada após a entrega:** `.automation/DONE` criado; `entrelinhas-dev-retomada.timer` desabilitado/inativo e serviço inativo, com resultado success. O script e os modelos de units permanecem versionados em `servidor`. Nenhuma nova porta permanente foi aberta; slot 9/4190 permanece reservado para desenvolvimento futuro. Avisos preexistentes do registro em 4160/4170 foram preservados, sem tocar nesses projetos.
