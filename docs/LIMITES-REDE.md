# Limites de rede

A partir da correção da issue #15, estruturas de protocolo têm limites rígidos por instância de sala no navegador. Nenhuma métrica é enviada ao mantenedor: `diagnostics()` só retorna contadores/tamanhos agregados locais, sem conteúdo, nomes ou tokens.

| Recurso | Limite |
|---|---:|
| JSON do envelope recebido/publicado | 100.000 bytes |
| Pacote MQTT anunciado, incluindo cabeçalho | 110.000 bytes |
| Mensagem WebSocket binária | 256.000 bytes |
| Deduplicação de transporte | 2.500 IDs / 60 segundos |
| Fila de aplicação, incluindo operação em curso | 64 mensagens; 8 por origem/tópico |
| Peers de sessão | 64, no máximo 24 sem autenticação |
| Negociação sem login | Expira em 15 segundos |
| Peer sem atividade | Expira em 120 segundos; credencial de retomada segue a política da sessão |
| Ações deduplicadas | 2.048 IDs / 5 minutos |
| Publicações MQTT em voo por relay | 64 |
| Relays / assinaturas por sala | 2 / 8 |

Os limites de taxa usam rajadas com recuperação: transporte 300/s (rajada 600), por tópico 60/s (120), fila de sala 200/s (400), por origem 15/s (30); negociações ECDH 10/s (20) globalmente e 1/s (3) por ID. Mapas de taxa têm no máximo 128 chaves e expiram após 60 segundos sem atualização. IDs rotativos não criam mapas ilimitados.

O guard de MQTT verifica incrementalmente o comprimento anunciado antes de o parser acumular o corpo, inclusive quando o cabeçalho chega fragmentado. O tamanho do JSON é conferido antes do parse; os formatos de envelope, chave pública, IV/ciphertext, ação e projeção são conferidos antes de operações dispendiosas ou da atualização da interface. Hellos repetidos com a mesma chave reutilizam a negociação; negociações novas não ultrapassam a capacidade.

Ao exceder capacidade, mensagens podem ser descartadas. Isso não é confirmação de uma jogada: o protocolo existente retransmite a ação pendente e sincroniza o estado pelo host quando a comunicação se recupera. Backpressure de saída não cria uma fila ilimitada dentro do aplicativo; publicações só vão a clientes conectados e abaixo do teto de mensagens em voo. O fechamento da sala descarta pendentes; uma operação assíncrona já iniciada não deve persistir estado depois do fechamento.

Esses limites reduzem abuso de recursos na aplicação, mas não garantem disponibilidade sob ataque, nem limitam toda memória interna do navegador, sistema operacional ou broker. Metadados, autenticação do host, retenção local e infraestrutura dedicada são assuntos próprios, descritos nas políticas e issues correspondentes.

## Verificação

Testes unitários exercitam capacidade sob IDs novos, expiração, recuperação de taxa, fila bloqueada, MQTT fragmentado e estruturas inválidas. A campanha de navegador envia tráfego sintético inválido **apenas a brokers descartáveis locais**, depois continua as ações normais, disputa de cor e reconexões com 3/10 jogadores. Não usar brokers públicos para carga ou testes de abuso.
