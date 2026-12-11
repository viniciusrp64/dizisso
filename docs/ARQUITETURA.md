# Arquitetura

## Motor e autoridade

`src/engine/types.ts` define estados, ações, projeções, cores e motivos. `src/engine/game.ts` é puro: recebe estado, ator e ação; valida e devolve outro estado. Relógio e aleatoriedade são injetáveis nos testes. O navegador organizador é a única autoridade; mesmo ele usa uma projeção privada para renderizar a interface.

Fluxo: `lobby → clue → submit → vote → reveal → clue/finished`. Início e manutenção da sala são do organizador. Escolha, pista e voto pertencem ao jogador autenticado. Somente o organizador pode avançar quando toda a apresentação terminar. Tela central não envia jogadas, exceto quando é o próprio organizador.

O estado completo tem baralho, descarte, mãos, autoria, votos e resultado. `project()` devolve só a mão/voto do próprio participante, mesa sem autoria antes da revelação e indicadores de quem já enviou/votou. Nem a tela central recebe mãos alheias ou autoria antecipada.

Não há sorteio de carta durante a votação. A mesa é embaralhada uma vez, numerada de 1 a N e compartilhada na mesma ordem. O descarte só é reembaralhado quando o monte de compra termina; cartas em mão/mesa nunca entram nessa reciclagem.

## Rede e armazenamento

- `network/crypto.ts`: código, PBKDF2, AES-GCM, ECDH e HKDF.
- `network/channel.ts`: prova de sessão, contexto autenticado e janela de replay.
- `network/protocol.ts`: estruturas e validação em tempo de execução.
- `network/relay.ts`: transporte MQTT por WebSocket TLS, dois caminhos, inscrição e deduplicação.
- `network/room.ts`: autenticação, idempotência, ações, projeções, heartbeat e reconexão.
- `network/storage.ts`: sessão individual e snapshot exclusivo do organizador em localStorage. Nunca importar esses dados de outro projeto.

O snapshot inclui a identidade criptográfica do organizador e chaves de retomada dos lugares. Ele precisa permanecer no aparelho que criou a sala. Web Locks impede duas abas locais de assumirem a mesma sala. Os demais aparelhos retomam o próprio lugar com token individual, sem duplicar jogadores. Nenhuma credencial do GitHub ou de serviço pago é enviada ao navegador.

## Tabuleiro e apresentação

`components/Board.tsx` contém `boardPosition()`, peões, cartas da rodada, destaque da carta e legendas. A imagem de fundo é uma peça única. Casas, cartas e peões são elementos independentes posicionados por porcentagens sobre o objeto quadrado.

O motor cria `RoundResult` com início, fim do destaque e uma lista de movimentos. Ações com os mesmos pontos e motivo formam grupos. Cada movimento guarda posições anteriores/finais e horário absoluto. `displayedScore()` avança uma casa por passo; transições CSS fazem o deslocamento entre coordenadas. Pontos finais existem no motor após a apuração, mas o placar visual acompanha os movimentos até alcançá-los.

O cliente compensa a diferença de relógio a partir de cada projeção. Recarga/reentrada no meio da apresentação recupera a posição correspondente ao instante atual. A apresentação não depende de quantidade de frames, callbacks de CSS ou uma TV presente.

## Interface e assets

- `App.tsx`: orquestra as telas e diálogos; `Home`, `Lobby`, `Play`, `Board`, `Carousel`, `Rules` são componentes separados.
- `Carousel.tsx`: scroll-snap horizontal, setas e envio por gesto vertical. Seleção por seta permanece estável durante a animação de rolagem.
- `Card.tsx`: usa a arte definitiva; se ela falhar, mantém o ID e oferece recarga explícita. A cena vetorial fica restrita ao catálogo provisório de desenvolvimento.
- `cards.ts` + `public/assets/cards/manifest.json`: catálogo independente das regras.
- `styles/`: estilos separados de base, início, cartas, tabuleiro e partida.
- `hooks/`: relógio e áudio opcionais. Som desligado por padrão; leitura de movimentos apenas na central quando ativada.

## Alterações frequentes

| Mudança                     | Onde começar                                                                      |
| --------------------------- | --------------------------------------------------------------------------------- |
| Importar/substituir cartas  | `scripts/import-cards.mjs` e `docs/ARTE.md`                                       |
| Pontuação ou fim da partida | `engine/game.ts`, funções `resolve`, `act` e `createGame`                         |
| Tempo de destaque/passos    | `resolve()` e `displayedScore()`; manter os dois coerentes                        |
| Forma da trilha             | `Board.tsx`, `boardPosition()`, e `styles/board.css`                              |
| Fundo do tabuleiro          | `public/assets/board/tabuleiro-base.webp`                                         |
| Peão/modelo e cores         | `public/assets/pawns/peao-base.png`, `Pawn()` e `COLORS`                          |
| Regras de gestos            | `components/Carousel.tsx`                                                         |
| Broker próprio              | variável de build `VITE_RELAY_URLS`, lista de URLs `wss://` separadas por vírgula |
| Textos e disposição         | componentes correspondentes e `styles/`                                           |

Faça mudanças de regra no motor e teste as consequências; não reproduza regras na interface ou no relay. Não use o estado completo para renderizar telas de jogadores.

## Imagens e apresentação

`hooks/useCardImage.ts` mantém carregamento/erro por ID e compartilha o estado entre mão, mesa e ampliação. Falhas em imagens definitivas mostram aviso e recarga explícita, nunca outra cena; envio/voto dependem da imagem escolhida estar pronta. A recarga mantém o ID e tenta a mesma imagem com uma URL de recuperação. A ilustração vetorial fica restrita ao catálogo provisório.

Legendas preservam nomes até 100 caracteres na frase completa; acima disso usam a quantidade de jogadores. O destaque pode ser ampliado individualmente durante a revelação, sem pausar a linha do tempo dos demais. Aviso de reconexão é discreto após entrar na sala, com detecção existente de ausência do host por 18 s.
