# Changelog

Mudanças relevantes do Dizisso serão registradas aqui. O projeto utiliza numeração de versões no formato major.minor.patch.

## Não publicado

### Adicionado

- As opções da partida permitem desligar a vibração e salvam a preferência neste navegador (#51).

### Corrigido

- Digitar o código ou reabrir o convite da sala no mesmo navegador retoma o lugar salvo. Uma tentativa recusada ou a abertura da tela central da mesma sala preserva a sessão do jogador.
- Ao usar **Sair e guardar lugar**, o jogo avisa o organizador da ausência sem retirar a pessoa da partida.
- O aviso de saída permanece na rodada afetada e é limpo ao seguir para outra rodada (#30).
- O menu do organizador só oferece ajuda quando há uma ação pendente para o jogador desconectado (#32).
- Ao sair da sala, libera o bloqueio de suspensão de tela mesmo se o navegador ainda estava processando o pedido (#43).
- Tela central mostra quantas pessoas já enviaram suas cartas, sem contar quem narrou a rodada (#33).
- A narração da tela central pode terminar suas frases durante a revelação, mesmo quando começa outro movimento (#44).
- O relógio de animação atualiza a tela apenas até o fim da revelação (#45).
- A mão exibe as cartas ao lado da pista e do botão de envio em telas baixas na horizontal (#52).
- A tela de falha permite apagar os dados locais do jogo após confirmação e mostra uma referência curta (#49).
- Cliques e toques no espaçamento interno dos modais não os fecham mais; o fundo externo, Escape e o botão de fechar continuam funcionando (#41).
- Mudanças de fase e de vez são anunciadas ao leitor de tela, com foco no título da nova etapa (#53).

### Segurança

- CSP no build publicado, com origens de recursos/conexões restritas e configuração de relays validada; testes de bloqueio e de violações inesperadas (#19).

- Sessões/snapshots com expiração de 7 dias sem uso ou 30 dias de idade; limpeza explícita no início, cópias legadas e fechamento de outras abas atuais (#18).

- Convites vinculados à identidade do organizador, desafios frescos na negociação e proteção contra replay no protocolo v2; código/snapshots preservados, recarga de todos os aparelhos necessária (#16).

- Limites de payloads, filas, negociações, deduplicação e publicação MQTT, com validação de mensagens e recuperação após tráfego inválido (#15).

### Manutenção

- As abas iniciais respondem ao teclado e anunciam o painel ativo. O QR Code do lobby, o placar e o grupo de cartas de exemplo têm nomes acessíveis (#55).

- Avaliação dos relays públicos, plano de transporte dedicado e ensaio isolado de queda/recuperação dos dois caminhos (#17).

- A mudança de etapa ou rodada fecha confirmações do organizador que ficaram desatualizadas (#42).

- Instruções de agentes e continuidade de manutenção removidas do versionamento; configuração de manutenção permanece local.

- A sala de espera confirma a retirada de cada jogador e informa quando a partida ainda não pode começar (#50).

- Estrutura de governança para contribuições: código de conduta, formulários de issues e modelo de pull request.
- O carrossel respeita a preferência de movimento reduzido. Os controles têm alvos maiores, e os pontos e campos de entrada têm mais contraste (#56).
- Documentação preparada para contribuições externas, com versões em inglês do README e dos guias de contribuição e segurança (#64).

### Experiência de uso

- Avisos consecutivos não somem antes da hora; o aviso de cópia manual também desaparece (#40).

### Acessibilidade

- As cartas abertas anunciam a descrição da ilustração na imagem e no botão de ampliar (#54).

## 1.0.0 — versão inicial (versão declarada no package.json)

### Adicionado

- Jogo de associação de imagens para 3 a 10 participantes, com regras e pontuação próprias.
- Baralho com 120 ilustrações estáticas, tabuleiro e peões.
- Salas por código, link e QR Code, com central opcional para TV ou computador.
- Escolha exclusiva de cores no lobby, gestos de navegação e manual integrado.
- Reconexão e retomada de sessões no armazenamento local.
- Publicação via GitHub Pages, documentação de arquitetura, privacidade, segurança e licenciamento.

### Corrigido

- Recuperação de imagens sem substituição das cartas e melhorias na apresentação da revelação.
- Tratamento de disputas simultâneas pela cor do peão e persistência do aviso de conflito.
- Compatibilidade de retomada durante a migração da marca para Dizisso.

### Segurança

- Transporte WSS/MQTT e canais individuais criptografados, conforme as limitações descritas em SECURITY.md.
- Workflows com permissões mínimas, actions diretas fixadas por SHA e Dependabot configurado.

Este registro descreve a versão existente no código; não representa a criação de uma tag ou GitHub Release.
