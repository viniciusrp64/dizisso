# Política de segurança de conteúdo

A publicação de produção inclui uma CSP em `<meta http-equiv="Content-Security-Policy">` no começo do `<head>`, antes de scripts/estilos/imagens. `config/security.ts` gera a política no build do Vite; `network/config.ts` fornece a mesma lista validada de relays para a aplicação e a política. Não há política fixa divergente da configuração de transporte.

| Recurso | Permissão |
|---|---|
| Padrão | Bloqueado (`default-src 'none'`) |
| Scripts | Apenas arquivos da própria origem; sem scripts inline, event handlers inline ou eval |
| CSS | Arquivos da própria origem; atributos de estilo permitidos para coordenadas/cores/animações React |
| Imagens e fontes | Própria origem; sem data/blob/CDN |
| Conexões | Própria origem e até dois endpoints WSS exatos configurados no build |
| Objetos, frames internos, workers, mídia e manifest | Bloqueados |
| Base e envio de formulário | Bloqueados; os formulários React tratam submissão sem navegar |

`style-src-elem 'self'` restringe blocos de estilo nos navegadores atuais e `style-src-attr 'unsafe-inline'` permite os atributos dinâmicos usados no tabuleiro. `style-src 'self' 'unsafe-inline'` é fallback para navegadores anteriores à separação dessas diretivas; nesses motores o CSS inline fica mais permissivo. Isso não libera scripts inline. O MQTT usa timers nativos, evitando a tentativa automática de criar workers Blob. Em segundo plano o navegador pode limitar timers; a recuperação ao voltar continua necessária, e o host deve ficar aberto. O QR é SVG nativo no DOM, sem data URI. Web Audio gera os sons sem arquivo de mídia; serviços de síntese de voz do sistema não são controlados pela CSP da página.

`VITE_RELAY_URLS` aceita um ou dois endereços WSS separados por vírgula, sem usuário/senha, query, fragmento, curingas ou caracteres capazes de injetar diretivas. Configuração inválida faz o build falhar. Ao mudar o relay, reconstruir o site: o novo endpoint e a CSP são gerados juntos. A página publicada não permite injetar endereços arbitrários pelo convite. A preparação de autenticação dinâmica para um relay dedicado continua sendo trabalho separado do endpoint/CSP.

## Meta e headers

A [especificação CSP](https://www.w3.org/TR/CSP3/#meta-element) recomenda entregar a política por header quando possível. A modalidade meta não suporta `frame-ancestors`, `sandbox`, `report-uri` ou Report-Only e só cobre conteúdo que vem depois dela. Esta publicação Pages usa meta; o repositório não configura headers HTTP da plataforma. Não incluir diretivas ignoradas para aparentar uma proteção inexistente. `frame-src 'none'` bloqueia frames criados pela página; **não impede que outro site enquadre o jogo**.

Em uma hospedagem com controle de headers, servir a mesma política em `Content-Security-Policy`, acrescentar `frame-ancestors 'none'` e avaliar headers adicionais no proxy/servidor. Evitar políticas duplicadas divergentes: múltiplas CSP são cumulativas e a mais restritiva pode bloquear o aplicativo. Report-Only serve para experimentar uma mudança via header; coleta de relatórios exigiria decidir retenção/privacidade, não é ativada aqui.

CSP reduz a superfície de carregamento de conteúdo, mas não torna íntegro um script comprometido da própria origem, não protege o localStorage de outras páginas na mesma origem e não substitui validação, autenticação ou atualização de dependências. O isolamento atual e a recomendação de origem exclusiva estão em [ARMAZENAMENTO.md](ARMAZENAMENTO.md).

## Desenvolvimento e verificação

A política é inserida somente no build de produção. O servidor Vite de desenvolvimento precisa do cliente HMR e não representa a configuração de publicação; `vite preview` serve o build com a política. Os serviços locais de teste são descartáveis, em loopback e portas efêmeras.

A campanha de navegador verifica dois casos distintos:

1. Serve o HTML com a política de produção intacta e comprova o bloqueio de script inline, imagem/conexão externa não autorizada e WebSocket local não listado. As violações são esperadas apenas nessa página descartável. Verifica também o carregamento de fontes locais.
2. Para as partidas isoladas, o servidor **exclusivamente de testes** substitui apenas `connect-src` pelos dois brokers locais exatos. Todas as demais diretivas são as de produção. A campanha falha se houver violação inesperada enquanto testa QR, fontes, ilustrações, erro/recarga de carta, cores, movimentos, limpeza, retomadas e jogo com 3/10 pessoas. A substituição não modifica `dist/` nem o artefato publicado. O modo de teste público não faz essa substituição.

Os testes unitários verificam relays alternativos e rejeição de configuração perigosa. Nenhum relatório CSP é transmitido pelo aplicativo ao mantenedor: a instrumentação de eventos existe no teste local. Console/DevTools do navegador continuam disponíveis ao usuário. Chromium automatizado não equivale a teste em todos os navegadores físicos.
