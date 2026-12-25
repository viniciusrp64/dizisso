# Rede e recuperação

## Transporte

O transporte evita dependência de conexão direta entre aparelhos, negociações ICE e problemas de NAT ou isolamento do Wi-Fi.

Dizisso usa **MQTT por WebSocket TLS**, com tráfego de saída para dois serviços. Os aparelhos não precisam se alcançar pela rede local, não negociam ICE e não usam WebRTC. Isso retira do caminho a classe de falhas de conexão direta/NAT relatada. Os testes de navegador desativam `RTCPeerConnection` expressamente.

Relays padrão:

- `wss://broker.emqx.io:8084/mqtt`
- `wss://test.mosquitto.org:8081/mqtt`

Os dois recebem os mesmos pacotes autenticados; IDs removem duplicatas. Se um cair, o outro continua. Não se usa HiveMQ público: os termos daquele broker limitam sua finalidade a testes de conexão e não autorizam uma aplicação dependente dele.

EMQX/Mosquitto são serviços públicos compartilhados, sem SLA, conta dedicada ou garantia de disponibilidade. A configuração atual é experimental: as páginas dos provedores não oferecem uma base para prometer operação de produção. O [plano de relay dedicado](RELAY-PRODUCAO.md) registra a avaliação e os requisitos para crescimento. A rede ainda precisa permitir HTTPS e os dois endereços WSS acima; firewall que bloqueie todas essas saídas impedirá a sala. Um broker próprio em WSS/443 pode ser configurado por `VITE_RELAY_URLS` sem alterar motor ou interface.

Referências dos endpoints: [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker), [Mosquitto](https://test.mosquitto.org/). Nenhuma garantia de disponibilidade é presumida.

## Privacidade do jogo

TLS protege o transporte. Além disso, anúncios e negociação são autenticados/criptografados com AES-GCM, derivado do código de sala via PBKDF2. Cada aparelho negocia uma chave ECDH P-256 com o organizador; HKDF gera o canal AES-GCM individual. Mãos, votos e tokens de retomada só trafegam nesse canal privado. Um participante passivo que conheça o código da sala não tem a chave dos outros canais.

Tópicos são derivados por SHA-256; não contêm nomes ou o código legível. O aplicativo não usa MQTT retain para mensagens de jogo; somente para o anúncio criptografado da sala, verificado por validade de tempo. Essa configuração não controla logs ou retenção operacional dos provedores. Autoria e votos individuais só entram nas projeções públicas depois da apuração. O organizador, que executa a autoridade no navegador, é um participante confiável por definição; a solução não pretende esconder dele o estado que ele próprio mantém.

## Retomada

O organizador mantém estado e identidade criptográfica em localStorage. Mantenha esse aparelho com o jogo aberto e, durante a partida, preferencialmente à frente. Wake Lock é solicitado quando disponível, sem impedir o jogo quando o navegador não oferece esse recurso. Fechar/recarregar o organizador pausa a comunicação; os demais mantêm a tela e tentam novamente com a mesma identidade. O botão **Sua história continua** restaura a sala neste aparelho.

Para voltar, use **Sua história continua**, digite o mesmo código ou abra o convite original no mesmo navegador. Se houver uma sessão de jogador salva para a sala, o formulário mostra **Retomar partida**. O organizador confirma o token individual e devolve a mão, o placar e as jogadas já confirmadas na etapa atual. O apelido e o código sozinhos não dão acesso ao lugar de alguém.

![Formulário de retomada com nome e código fictícios](images/retomar.png)

O navegador guarda a última sessão confirmada. Cancelar uma tentativa, receber uma recusa ou abrir a tela central da mesma sala preserva o lugar salvo. Entrar em outra sala com sucesso pode substituí-lo. A retomada depende dos dados locais e da manutenção da vaga pelo organizador.

Ao tocar em **Sair e guardar lugar**, o jogador avisa o organizador pelo canal autenticado. O organizador marca a pessoa como desconectada e reserva seu lugar. Se a aba for fechada de repente, o aviso não chegar ou o organizador usar uma versão anterior, a verificação periódica detecta a ausência após mais de 32 segundos sem comunicação. O organizador pode aguardar, fazer uma escolha aleatória pelo menu quando disponível ou pular a rodada sem pontos. As retransmissões usam o mesmo identificador da jogada para evitar cartas ou votos extras.

## Testes

Testes locais iniciam dois brokers isolados e um servidor estático em `127.0.0.1`, **porta 0**, e encerram todos ao sair. O parâmetro `relay` só é aceito quando a página está em localhost/127.0.0.1 e só pode apontar para WebSockets nesses endereços. Convites públicos não podem injetar relays arbitrários.

`E2E_LIVE=1` exercita os relays reais. `BASE_URL` permite testar o build publicado. Esses ensaios não substituem aparelhos físicos em Wi-Fi/4G distintos; os limites medidos estão no progresso do projeto. Não registrar payloads descriptografados, snapshots ou tokens em logs de rede.

## Compatibilidade e marca

Os identificadores de protocolo e a trava de organizador mantêm o namespace técnico original, `entrelinhas`, para preservar códigos e dados locais. A rede atual usa v2: todos os aparelhos precisam recarregar; não há downgrade automático para v1. Esse identificador fica isolado em `network/compat.ts`; não é a marca apresentada ao jogador. Na primeira abertura do Dizisso na mesma origem, dados locais são copiados uma vez para chaves `dizisso.*`, sem sobrescrever dados novos. A marca de migração evita ressuscitar uma sessão antiga depois da saída. Limpar todos os dados do site apaga também as cópias antigas.

A hospedagem de arquivos é GitHub Pages, enquanto a autoridade da partida é o navegador organizador. Relays são infraestrutura externa de transporte, não um banco de partidas operado pelo responsável. Veja [PRIVACY.md](../PRIVACY.md).

Com a mudança de slug do repositório, o endereço Pages também muda. O GitHub redireciona URLs do repositório, mas não promete redirecionar o site Pages antigo. Convites antigos com a URL anterior devem ser compartilhados novamente pelo novo site ou abertos com o mesmo código no endereço atual. A origem github.io continua a mesma para o armazenamento local.

### Retomada com armazenamento cheio

Se a migração não terminar por falta de espaço, a leitura pode usar os dados legados e a gravação pode substituir o slot antigo em vez de exigir uma segunda cópia completa. Dados novos têm prioridade. A saída explícita que descarta a sessão remove as chaves nova e antiga de sessão, impedindo sua restauração mesmo se o marcador não pôde ser salvo. Preferências e snapshots permanecem sujeitos à capacidade do navegador; nenhuma migração promete espaço ilimitado.

## Limites de recursos

Mensagens, filas, negociações, deduplicação e publicações em voo têm tetos e expiração. Excesso pode ser descartado e recuperado por retransmissão/sincronização. Os valores e limites das garantias estão em [LIMITES-REDE.md](LIMITES-REDE.md).

## Identidade e versão de rede

Convites/QR vinculam a chave do host, e a sessão preserva essa identificação. Negociação com desafios frescos e mensagens ligadas à época/tópico/contador impedem aceitar pacotes de canais anteriores. O modo só código usa confiança no primeiro contato. Veja [IDENTIDADE.md](IDENTIDADE.md) para garantias, compatibilidade e limites.

## Retenção local

Sessões/snapshots e cópias de compatibilidade expiram por inatividade (7 dias) ou idade (30 dias). A limpeza ocorre na abertura/leitura/gravação; dados antigos recebem uma janela única de migração. A tela inicial oferece remoção explícita. Políticas, armazenamento cheio e limitação de origem em [ARMAZENAMENTO.md](ARMAZENAMENTO.md) e [PRIVACY.md](../PRIVACY.md).
