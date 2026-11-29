# Continuidade — Dizisso

## Estado atual

Rebrand autorizado em 28/11/2026: marca **Dizisso**, créditos a [Vinicius](https://github.com/viniciusrp64), MIT, documentação e capturas para preparação de abertura do código. Repositório deve permanecer **privado** até o dono conferir e decidir publicá-lo. Destino do repositório: `viniciusrp64/dizisso`; site: https://viniciusrp64.github.io/dizisso/.

Duas passagens concluídas; 44 testes/typecheck/build/assets, links locais e sessões locais de 3/10 jogadores com duas rodadas cada passaram. Quatro screenshots atuais no README. Agente independente conferiu e apontou uma borda de quota na migração: corrigida com fallback de leitura/gravação e descarte das duas chaves de sessão na saída, com 46 testes verdes. A rechecagem independente aprovou a correção, sem achados materiais pendentes. Evidências de CI/publicação e commits finais são rastreadas na [PR #7](https://github.com/viniciusrp64/dizisso/pull/7) e nos workflows do repositório. Não confundir preparação de abertura com autorização para tornar o repositório público.

## Escolha da cor do peão — pedido posterior ao rebrand

- Cada participante pode trocar somente a própria cor no lobby. Paleta com 12 cores para até 10 vagas, garantindo opções livres mesmo na sala cheia. Cor inicial automática preservada se não trocar.
- Ocupação validada no motor/organizador sobre o estado atual; escolha concorrente tem um vencedor, sem duplicação nem troca forçada da cor alheia. Desconectados mantêm reserva até remoção; a cor liberada por troca/remoção volta à paleta.
- Cores preservadas na retomada e revanche; troca bloqueada após início e para centrais sem jogador. Validação de cores únicas também no início.
- 59 testes/typecheck e build passaram. Navegador local com 3 jogadores/duas rodadas passou, incluindo disputa simultânea de dois clientes via relays com entregas temporariamente retidas: apenas um vencedor, aviso ao perdedor e nenhuma cor duplicada. CI e publicação ficam registrados na PR desta alteração e no progresso do ambiente de manutenção.

## Funcionalidade vigente

- 3–10 jogadores; três usam 7 cartas em mão, narrador envia 1, outros 2; de quatro a dez, 6 em mão e um envio por pessoa. Sempre um voto por não narrador.
- 120 imagens finais importadas, tabuleiro/peão estáticos, carrossel por toque/setas/gestos, QR/código/link e central opcional sem vaga.
- Pontuação e empate no manual; meta de 30. Destaque por 7,5 s, movimentos com mais 2 s por grupo, avanço exclusivo do organizador.
- Narrador observa cartas na votação sem votar. Host pode retirar outros participantes, cancelando rodada não pontuada; adapta 4→3 e encerra sem vencedor abaixo de três. Retirada aguarda apresentação terminar.
- Imagens definitivas com erro mostram aviso/Recarregar imagem, sem trocar a cena; envio/voto aguardam prontidão. Legendas com mais de 100 caracteres usam quantidade de jogadores. Destaque ampliável no celular; votos com contagens maiores; espera discreta pelo host.
- Transporte por WSS/MQTT em dois relays públicos, canais individuais criptografados, host como autoridade e recuperação local. Nenhuma promessa de anonimato, ausência de dados locais ou disponibilidade dos provedores.

## Histórico resumido

PR #1: implementação inicial. #2: documentação de entrega. #3: manual completo. #4: 120 cartas finais. #5: ritmo/participantes. #6: recuperação de imagens e legibilidade. A revisão dessas entregas permanece no Git; nomes, caminhos locais de desenvolvimento e metadados antigos não foram reescritos.

Antes do rebrand, main `95e19cd95eec705ecdb9d20fefa83e99d6e54ada`; CI #6 `46202299488`, Pages `46202847616`, 41 testes e campanhas de navegador com 3/10 passaram. Testes publicados de três jogadores/uma rodada com relays reais, restauração de ambos os lados e falha/recarga da carta 14 passaram. Não são testes físicos Wi-Fi/4G ou TV a distância.

## Compatibilidade

Wire namespace/trava do host são mantidos por `src/network/compat.ts`. Migração local copia uma vez as chaves antigas, não sobrescreve dados novos e não apaga a cópia antiga. Não confundir chaves de compatibilidade com apresentação da marca. Limpar dados do site remove essas cópias.

## Operação e continuidade

As duas passagens e a auditoria independente do rebrand foram concluídas. Para conferir a entrega publicada, use a PR #7 e seus workflows; o registro final de execução também fica no progresso do ambiente de manutenção. Novas alterações seguem branch/PR/CI verde/merge. Preserve a visibilidade privada até decisão explícita do dono. Links antigos do Pages devem ser atualizados para `/dizisso/`; códigos/sessões têm compatibilidade conforme REDE.md.

A automação antiga de retomada por quota foi encerrada na entrega inicial; não reativá-la para este rebrand.
