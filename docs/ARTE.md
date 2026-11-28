# Arte e importação

## Cartas finais

São **120 imagens independentes**, uma por carta. Proporção vertical **2:3**, ideal **1024 × 1536**, mínimo aceito pelo importador **400 × 600**. Nome: `carta-001.webp` até `carta-120.webp`. PNG/JPG também são aceitos na entrada e convertidos para WebP. Sem texto, números, moldura ou marca.

As cenas devem variar, mas manter linguagem visual consistente. Motivos que atravessam assuntos diferentes permitem que várias cartas combinem com uma pista. Evitar tanto 120 imagens completamente desconexas quanto conjuntos de cartas quase idênticas.

Prompt fornecido ao dono no início:

> Crie um baralho original de 120 ilustrações para um jogo de associação de ideias e pistas ambíguas. Entregue cada imagem separadamente, nomeada de carta-001.webp a carta-120.webp, em proporção vertical 2:3, idealmente 1024 × 1536.
>
> Linguagem visual consistente: pintura editorial surrealista, textura delicada, cores ricas, iluminação expressiva e composição legível na tela de um celular. Crie uma identidade própria, sem copiar cartas, personagens ou a linguagem particular de um artista.
>
> Cada carta deve contar uma pequena história visual aberta a várias interpretações, combinando de dois a quatro elementos inesperados. Varie entre cenas delicadas, engraçadas, misteriosas, melancólicas, festivas e absurdas. Evite uma única interpretação óbvia.
>
> Distribua as 120 cartas em 12 famílias de 10: tempo e memória; viagens e caminhos; sonhos e noite; natureza e transformação; casas e refúgios; encontros e solidão; festas e máscaras; máquinas e invenções; mar e profundezas; céu e gravidade; segredos e descobertas; pequenos acontecimentos impossíveis. Não escreva esses temas nas imagens.
>
> Faça motivos recorrentes atravessarem famílias diferentes — chaves, janelas, escadas, pássaros, relógios, barcos, sombras, fios e sementes — mudando seu significado e contexto. Isso deve permitir que várias cartas combinem com uma mesma pista, sem criar pares quase idênticos. Varie enquadramentos, ambientes, personagens e paletas; não repita a composição.
>
> Sem texto, letras, números, marcas, molduras ou símbolos de interface. Sem conteúdo explícito ou violência gráfica. Preserve os elementos importantes longe das bordas para permitir pequenos recortes.
>
> Entregue também um manifest.json com uma lista de objetos contendo id, file e uma descrição curta da cena em português, destinada somente à organização dos arquivos, sem aparecer durante o jogo.

## Importar

O manifesto entregue pelo artista pode ser uma lista ou objeto com campo `cards`; IDs numéricos ou como `carta-001` são aceitos para as descrições. Os IDs do jogo permanecem 1–120. O importador valida o lote inteiro, converte/comprime as imagens para até 800 × 1200 e atualiza o catálogo. Pode importar uma parte agora e completar depois; o aviso de baralho de ensaio só desaparece quando as 120 cartas tiverem arte final.

Como usuário `rp`, ajuste apenas o caminho da pasta de imagens:

```bash
# Entre no projeto e configure o Node.
cd /home/rp/projetos/entrelinhas
export PATH=$HOME/.local/node/bin:$PATH

# Importe as imagens da pasta escolhida.
npm run cards:import -- /caminho/para/as/cartas

# Confira os arquivos, as regras e o build.
node scripts/check-assets.mjs
npm run check
npm run build
```

Depois, branch + PR + CI verde + merge publica no mesmo endereço. Não é preciso alterar lógica de partida, gestos ou tabuleiro. Nenhuma imagem é gerada durante o jogo.

## Arte integrada

`public/assets/board/tabuleiro-base.webp`: imagem única, vista superior, 1024 × 1024, ilha onírica com centro livre. Casas, peões e cartas ficam sobre a imagem por coordenadas.

`public/assets/pawns/peao-base.png`: explorador cerâmico neutro, 384 × 384, transparência real. A máscara alpha e a textura são coloridas em CSS para as dez cores.

Ambos foram gerados com a ferramenta de imagens nesta sessão e inspecionados. Originais locais preservados em `/home/rp/.codex/generated_images/01a221e3-8882-72a0-8154-1de0ccb83f8f/`. O site referencia apenas cópias dentro deste repositório.

As 120 ilustrações definitivas do dono foram importadas em 28/11/2026, com o manifesto de descrições. O catálogo usa os arquivos WebP locais e `provisional: false`. O componente mantém a arte vetorial como fallback para desenvolvimento; o baralho publicado usa as imagens finais.
