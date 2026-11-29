# Dizisso

Leia README.md, docs/PROGRESSO.md, docs/ARQUITETURA.md, PRIVACY.md e SECURITY.md antes de trabalhar. Responda em português.

- Repositório `viniciusrp64/dizisso`; mantê-lo privado até o responsável decidir torná-lo público. Branch + PR, CI verde e merge. Nunca force-push ou reescreva o histórico da main.
- Neste ambiente compartilhado, leia também `~/servidor/README.md`, PORTAS.md e docs/PROGRESSO.md antes de usar serviços. Não alterar outros projetos nem produção. Preview só em loopback/portas registradas; testes usam porta 0.
- Motor separado de rede/interface. Estado completo apenas no organizador; projeções individuais nunca incluem mãos alheias ou votos/autoria antes da revelação.
- Marca visível: Dizisso. O namespace antigo em network/compat.ts é um identificador de protocolo deliberadamente estável; não o substituir sem migração e testes. Preservar retomadas e códigos de sala; links da URL antiga precisam usar o endereço novo.
- Baralho com 120 imagens finais estáticas. Nunca gerar imagens durante partidas nem substituir uma arte com erro por outra cena. Respeitar MIT e licenças de terceiros.
- Não prometer ausência de armazenamento: localStorage guarda sessões, estado/chaves do host e preferências; relays/hospedagem recebem metadados. Documentar limites honestamente.
- Atualize progresso em cada marco. Testes automatizados não provam funcionamento físico em todas as redes/aparelhos. Não versionar tokens, snapshots locais ou dados reais de jogadores.
