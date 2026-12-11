# Plano de relay para crescimento

Avaliação em 01/12/2026, issue #17. **Este documento é um plano, não um serviço já implantado.** O site continua estático no GitHub Pages e a autoridade continua no navegador organizador. Nenhuma compra, conta, domínio, serviço permanente ou infraestrutura de outros projetos é alterada por esta entrega.

## Decisão

Manter a configuração atual apenas como demonstração experimental e preparar uma migração para transporte operado para o jogo antes de promover uso que dependa de disponibilidade. Preferência inicial: Mosquitto dedicado, WSS/443 e emissor de credenciais efêmeras; avaliar serviço gerenciado se a manutenção exceder o orçamento. A simplicidade para o jogador deve continuar: abrir link/QR, escolher apelido e entrar, sem conta pessoal.

## Provedores atuais

| Serviço | O que a fonte oficial informa | Consequência |
|---|---|---|
| [EMQX público](https://www.emqx.com/en/mqtt/public-mqtt5-broker) | Ambiente público para prototipar, aprender e testar; mensagens observáveis por outros usuários. A [orientação de WSS](https://www.emqx.com/en/blog/connect-to-mqtt-broker-with-websocket) recomenda evitar produção. | Não tratar como infraestrutura contratada nem presumir autorização de uso de produção. Criptografia do aplicativo continua necessária. |
| [test.mosquitto.org](https://test.mosquitto.org/) | Permite aplicações sem abuso, mas pede não depender dele para algo importante. Pode executar versões experimentais; TLS/WebSockets podem faltar. | Cliente precisa sobreviver a reinícios. Não usar para benchmark/carga nem prometer continuidade. |

As páginas consultadas não estabelecem um prazo contratual de retenção operacional nem uma quota estável de disponibilidade para este jogo. Ausência de uma quota publicada não significa capacidade ilimitada. O anúncio usa retain; dados da partida não. Isso não determina o que os operadores registram. Rever políticas e termos novamente ao escolher fornecedor; não há parecer jurídico ou SLA próprio do Dizisso.

## Arquitetura proposta

```mermaid
flowchart LR
  A[GitHub Pages: interface e imagens] --> B[Navegadores dos jogadores]
  B -->|HTTPS 443: admissão e renovação| C[Emissor de credenciais efêmeras]
  B -->|WSS 443: ciphertext MQTT| D[Broker dedicado]
  C --> E[Validação de capacidade, quotas e ACL]
  E --> D
```

O broker não executa o motor nem precisa receber mãos/pistas em claro. TLS termina no proxy/broker. Certificados válidos, renovação automatizada, TLS moderno e entrada pública apenas em 443; listener interno em loopback/rede isolada. Console administrativo inacessível ao público. Limites de CPU/memória e logs independentes do restante da máquina.

### Autenticação e ACL

Uma senha fixa distribuída no JavaScript não é segredo e não resolve o acesso. O emissor guarda suas chaves de assinatura no servidor, cria capacidades aleatórias por sala/convite e emite credenciais curtas (proposta: 15 minutos, renovação antecipada). O broker valida assinatura/expiração/audiência e aplica regras por papel, sala e cliente. A prova de posse deve ligar a capacidade ao identificador/chave do cliente; inventar clientId não concede acesso.

| Papel | Publicar | Assinar |
|---|---|---|
| Organizador | `sala/info`, `sala/down/<cliente-autorizado>` | `sala/hello`, `sala/up/+` |
| Jogador/tela | `sala/hello`, `sala/up/<próprio-id>` | `sala/info`, `sala/down/<próprio-id>` |

Negar por padrão: outras salas, curingas globais, `$SYS`, bridge/admin e retain fora do anúncio do host. O host cria a sala com capacidade de organização; participantes recebem apenas capacidade de entrada no convite. O emissor valida o registro/autorização antes de conceder o papel e nunca permite que um participante se declare host. Definir/revisar o protocolo de capacidades e revogação em implementação própria antes de ativar o serviço. Remoção revoga o lugar, e expiração não transfere autoridade.

A [documentação de autenticação do Mosquitto](https://mosquitto.org/documentation/authentication-methods/) diferencia autenticação e autorização; o [manual de configuração](https://mosquitto.org/man/mosquitto-conf-5.html) detalha limites e persistência. A integração efetiva exigirá plugin/API compatível com credenciais dinâmicas. Trocar apenas `VITE_RELAY_URLS` altera o endpoint, mas **não implementa o emissor nem essas ACLs**.

### Quotas e retenção

Valores iniciais de planejamento, sujeitos a ensaio isolado: 12 aparelhos por sala, 5 salas simultâneas no piloto, teto global de conexões e de aberturas/renovações, pacote máximo de 110 KB, fila MQTT de no máximo 64 pacotes por cliente e taxa compatível com [os limites do aplicativo](LIMITES-REDE.md). Quota por conexão, capacidade e sala; IP é limite auxiliar com tolerância para amigos no mesmo Wi-Fi. Limitar subscriptions, bytes em voo e filas também no broker/proxy. Rejeitar acima do teto com mensagem recuperável, sem fila infinita.

Persistência de mensagens desativada, sessões MQTT limpas, sem histórico de mensagens ou integração com banco. Anúncio retido somente em memória, com remoção no encerramento e expiração máxima proposta de 2 minutos; usar suporte validado a expiração ou janitor, pois MQTT 3.1.1 atual não oferece Message Expiry. Reinício do broker limpa o anúncio, e o heartbeat do host o repõe.

Emissor mantém somente permissões/revogação em memória, com TTL de sala proposto de 6 horas renovável enquanto o host está ativo. Não armazenar o estado do jogo, apelidos ou pistas. Reinício do emissor pode exigir renovar capacidades/convite; testar e informar esse comportamento antes de produção. Logs não incluem payload, token, capacidade, query ou código. Métricas agregadas de conexões, erros, descartes, latência e memória; logs mínimos de erros por até 24 h, sem IP se dispensável. Confirmar também os registros do proxy, provedor e monitoramento.

## Capacidade e custos

O teste atual comprova fluxo com até 10 jogadores e central, não capacidade comercial do broker. Antes de aumentar o piloto: medir RSS/CPU, p95 de ida/volta, egress, filas e recuperação em ambiente dedicado autorizado, com gerador sintético limitado. Meta inicial proposta: confirmação p95 abaixo de 1 segundo e recuperação em até 30 segundos em primeiro plano; não é garantia em celular suspenso. Saturação deve rejeitar novas admissões, preservar salas existentes e alertar o operador.

Modelo para orçamento, **não medição**: 10 aparelhos remotos, projeção média de 3 KiB, até 30 projeções/minuto por aparelho somando ping e heartbeat, 60 minutos, dois relays e cobrança de ingresso+saída resultam em cerca de 211 MiB por sala-hora só em projeções. Somar anúncios, ações, rajadas, TLS/MQTT e retransmissões; reservar inicialmente 0,3–0,6 GiB por sala-hora e medir. As cartas são baixadas do Pages e não entram no MQTT. Um relay reduz a duplicação, mas elimina a redundância desse caminho.

| Alternativa | Custo e responsabilidade |
|---|---|
| Mosquitto em VPS dedicado | Envelope de orçamento sugerido de US$ 5–15/mês para piloto, **estimativa interna, sem cotação**, mais domínio, impostos, transferência excedente e manutenção. Revalidar fornecedor/região/capacidade antes de contratar; usar servidor existente não tem custo operacional zero. |
| [EMQX Cloud Serverless](https://www.emqx.com/en/pricing) | Página consultada oferece 1 milhão de minutos de sessão e 1 GB de tráfego/mês de franquia, com excedente cobrado. Com 11 aparelhos são 660 minutos de sessão por sala-hora por broker; a franquia de tráfego pode acabar muito antes da de minutos. Conferir [tarifas por região/plano](https://docs.emqx.com/en/cloud/latest/price/pricing.html), autenticação dinâmica, ACLs e 443 antes da escolha. Franquia não equivale a operação gratuita ilimitada. |
| Dois relays operados independentemente | Aumentam custo e trabalho; duas instâncias no mesmo VPS não protegem da queda da máquina. Só adotar quando métricas justificarem, com o mesmo emissor/ACL e falhas independentes. |

O custo do emissor, monitoramento, atualizações e incidentes existe nas duas opções. Não registrar cartão/conta nem ativar cobrança automaticamente. Provedor/região e política de dados precisam constar na privacidade efetiva quando houver implantação.

## Migração e fallback

1. Implementar/revisar emissor, capacidades, ACLs e limites em staging isolado; validar negações entre salas e papéis, expiração/renovação, remoção, reinício e rajadas locais.
2. Publicar build de teste com endpoint WSS/443 e CSP correspondente. Fazer testes manuais Wi-Fi/4G, Safari/iOS e redes restritivas, sem reaproveitar dados de produção.
3. Atualizar documentação/privacidade e avisar que todos precisam da mesma versão/configuração. Convites carregam o perfil de transporte validado, sem aceitar URLs arbitrárias do usuário. A seleção desse perfil ainda precisa ser implementada; hoje `VITE_RELAY_URLS` é configuração de build.
4. Pilotar novas salas no relay dedicado. Não dividir uma mesma sala entre builds com endpoints sem caminho comum. Salas antigas terminam no perfil anterior; não copiar snapshots/chaves para servidores.
5. Monitorar e só então ampliar. Rollback conserva o perfil das salas existentes ou informa criação de nova sala. Falha no dedicado não aciona silenciosamente brokers públicos: fallback apenas para outro relay operado e autorizado, com a mesma política de dados.

Não há migração automática de autoridade: se o host fecha, o relay não assume o motor. Queda de todos os caminhos suspende confirmações, preserva a tela e exige recuperação. Não mostrar sucesso de jogada antes da confirmação do host.

## Evidência automatizada

`npm run test:e2e` usa dois brokers descartáveis em loopback/porta efêmera. No cenário de 3 pessoas, ambos os caminhos rejeitam conexões até o aviso de espera aparecer; depois voltam e os mesmos lugares/cores continuam antes da partida normal e das retomadas. No cenário de 10, um caminho é encerrado e o jogo continua pelo outro até vitória/revanche. Nenhum desses testes atinge infraestrutura pública. Essa evidência cobre o cliente atual, não certifica o broker/emissor propostos nem o SLO de produção.
