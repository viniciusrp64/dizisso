# Dizisso

[Read this in English](README.en.md)

**Uma pista. Muitas histórias.**

Dizisso é um jogo gratuito de imaginação, pistas e associação de imagens para **3 a 10 pessoas**, cada uma no próprio celular. Uma pessoa escolhe uma carta e inventa uma pista; as outras colocam cartas que também poderiam combinar com ela. Depois, todo mundo tenta descobrir qual era a verdadeira.

A graça está na conversa: uma pista pode parecer óbvia para alguém e significar uma coisa completamente diferente para outra pessoa. O Dizisso leva essa experiência para o navegador, com cartas ilustradas, peões coloridos e uma revelação compartilhada pelo grupo.

**[Jogar agora](https://viniciusrp64.github.io/dizisso/)** · **[Como jogar](#como-jogar)** · **[Privacidade](#privacidade-sem-promessas-vagas)** · **[Licença MIT](LICENSE)**

Projeto pessoal de **[Vinicius — @viniciusrp64](https://github.com/viniciusrp64)**, criado como experiência de produto e desenvolvimento, com auxílio de ferramentas de IA. É gratuito, sem anúncios e sem cadastro. Código e materiais próprios disponibilizados sob MIT, com os avisos de terceiros preservados.

## Um pouco do jogo

![Tela inicial do Dizisso, com cartas ilustradas e entrada por nome e sala](docs/images/inicio.png)

<table>
<tr>
<td width="50%"><img src="docs/images/cartas.png" alt="Mão do narrador no celular, com navegação lateral e campo para escrever uma pista" width="340"/><br/><em>Escolha uma imagem e invente uma pista.</em></td>
<td width="50%"><img src="docs/images/revelacao.png" alt="Carta verdadeira em destaque no celular durante a revelação" width="340"/><br/><em>Descubram a carta e acompanhem os pontos.</em></td>
</tr>
</table>

![Tela central do Dizisso com tabuleiro, cartas e placar](docs/images/central.png)

As capturas são de sessões automatizadas com participantes fictícios. A central é opcional: o grupo também joga do começo ao fim apenas com os celulares.

## O que você precisa

- De **3 a 10 jogadores**, com um navegador atualizado em cada aparelho.
- Internet durante a partida. Os aparelhos podem estar em redes diferentes, desde que consigam acessar o site e os relays.
- Uma pessoa para criar a sala e manter o jogo aberto no aparelho organizador.
- Opcionalmente, um navegador numa TV, computador ou tablet para acompanhar o tabuleiro. A central não ocupa uma vaga.

Não precisa instalar aplicativo, criar conta ou gerar imagens. O baralho tem **120 ilustrações estáticas**, e o descarte volta ao jogo quando o monte de compra termina.

## Começar em um minuto

1. Abra **[Dizisso](https://viniciusrp64.github.io/dizisso/)**, escolha um apelido e crie uma sala.
2. Compartilhe o **QR Code, link ou código de oito caracteres**.
3. Seus amigos entram pelo próprio navegador. O organizador também pode jogar.
4. Na sala de espera, cada pessoa pode escolher a cor do seu bonequinho. São 12 opções para até 10 pessoas, sem cores repetidas; a primeira confirmação fica com a cor disputada, mantendo a cor anterior de quem não conseguiu a troca.
5. Com pelo menos três pessoas, o organizador inicia a partida.

O manual completo está no botão **Como jogar**: no início, na sala de espera e no menu da partida. Para usar uma TV, procure **Outras formas de jogar** no início ou a opção de tela central no menu.

## Como jogar

**Uma pessoa narra.** Ela escolhe uma carta da própria mão e escreve uma pista: uma palavra, frase ou associação que deixe alguma dúvida.

**As outras tentam confundir.** Cada pessoa escolhe uma carta que também combine com a pista. Todas são embaralhadas e numeradas igualmente nos aparelhos, sem mostrar a autoria.

**O grupo vota.** Cada não narrador confirma um voto na carta que acredita ser a do narrador. Ninguém vota na própria carta. O narrador pode observar a mesa, mas não vota. Os votos ficam secretos até todos terminarem.

**A história se revela.** A carta verdadeira aparece em destaque. Os peões caminham com a quantidade de pontos e o motivo. A carta pode ser ampliada individualmente. Quando a apresentação termina, somente o organizador avança para a próxima história.

| Quantidade | Cartas em mão no início da rodada | Narrador envia | Cada outro jogador envia | Cartas na mesa |
|---|---:|---:|---:|---:|
| 3 pessoas | 7 | 1 | 2 | 5 |
| 4 a 10 pessoas | 6 | 1 | 1 | Uma por pessoa |

Mesmo com três pessoas, cada não narrador tem **apenas um voto**. Ao terminar a rodada, vocês mantêm as cartas não utilizadas e repõem as que foram jogadas.

### Pontos e fim da partida

- **Alguns acertaram, mas não todos:** narrador e quem acertou ganham **3 pontos**.
- **Todos acertaram ou ninguém acertou:** narrador ganha **0**; todos os outros ganham **2 pontos**.
- Cada não narrador também ganha **1 ponto por voto recebido em suas cartas**, além da pontuação acima.

Ao fim de uma rodada em que alguém chega a **30 pontos**, vence quem tiver a maior pontuação. Empatados no maior valor compartilham a vitória. O bônus por votos recebidos não tem teto; em grupos grandes, uma boa isca pode render vários pontos.

### Controles e situações comuns

Deslize para os lados ou use as setas para comparar cartas. Toque para ampliar. Para enviar, arraste para cima ou use o botão. No modo de três pessoas, selecionar a segunda carta confirma o envio das duas. Votos confirmados são definitivos.

Se uma imagem falhar, use **Recarregar imagem**. O jogo mantém a mesma carta e aguarda o carregamento da imagem escolhida antes de permitir enviar ou votar.

Se alguém precisar sair, o organizador pode retirar a pessoa pelo menu, com confirmação. Uma rodada ainda não pontuada é cancelada sem pontos; os pontos já revelados são preservados. A remoção aguarda a apresentação terminar. A partida continua com pelo menos três pessoas e se encerra sem vencedor se restarem duas. O organizador precisa permanecer responsável pela sala.

## Privacidade, sem promessas vagas

**Não há cadastro, anúncios, analytics ou banco de dados próprio de jogadores.** O responsável pelo projeto não recebe automaticamente um histórico das partidas. Ainda assim, há dados salvos no aparelho e mensagens transmitidas pela internet:

| Onde | O que acontece |
|---|---|
| Seu navegador | Salva a sessão e preferências para você retomar. |
| Navegador organizador | Salva também o estado completo da sala, mãos, votos e chaves de retomada. |
| Relays EMQX e Mosquitto | Transportam mensagens criptografadas e recebem metadados técnicos de conexão. |
| GitHub Pages | Entrega o site, imagens e fontes; o GitHub recebe as requisições de acesso. |

Sessões e salas salvas expiram após **7 dias sem uso ou 30 dias desde a criação**. A limpeza ocorre ao abrir/retomar/gravar; não roda com o navegador fechado. O armazenamento não é um cofre criptografado. Na tela inicial, **Apagar dados deste aparelho** remove sessões, salas, chaves, preferências e cópias antigas após confirmação. Apagar os dados do organizador perde a recuperação daquela sala. O Pages atual compartilha origem com outros projetos do mesmo domínio; detalhes e migração de dados antigos em [armazenamento e isolamento](docs/ARMAZENAMENTO.md).

Os provedores de hospedagem e relay podem manter registros técnicos conforme suas práticas. O jogo não promete anonimato ou ausência total de logs de terceiros. Evite informações pessoais nas pistas e jogue com um organizador de confiança.

Leia a descrição completa em **[PRIVACY.md](PRIVACY.md)**. Os créditos, a licença e um resumo de privacidade também ficam disponíveis dentro do jogo, em **Sobre e privacidade**.

## Como os celulares se encontram

O **GitHub Pages hospeda os arquivos estáticos**: interface, cartas, fontes e imagens do tabuleiro. Ele não calcula a pontuação nem guarda as salas em um banco de dados do projeto.

Quem criou a sala é o **host da partida**: o próprio navegador organiza as cartas, valida as jogadas e distribui a cada pessoa somente o que ela pode ver. Dois serviços públicos de mensagens, **EMQX e Mosquitto**, levam os pacotes criptografados entre os aparelhos. Não é preciso que os celulares se conectem diretamente entre si ou estejam no mesmo Wi-Fi.

```mermaid
flowchart LR
  G[GitHub Pages] -->|Site, cartas e fontes| H[Navegador organizador]
  G -->|Site, cartas e fontes| J[Celulares e central]
  H <-->|Mensagens criptografadas por WSS| R[Relays EMQX e Mosquitto]
  R <-->|Mensagens criptografadas por WSS| J
```

**O host deve manter a página aberta.** Trocar de aplicativo, suspender o navegador, ficar sem bateria ou perder a internet pode interromper o andamento. A retomada existe no mesmo aparelho, mas não há transferência automática de organização. O transporte padrão é experimental, usando relays públicos de teste, sem garantia de disponibilidade; redes que bloqueiem suas conexões podem impedir a partida. Não há modo offline nem sincronização de conta entre aparelhos.

## Licença, créditos e inspiração

**[MIT](LICENSE)** para código, documentação e materiais próprios, na extensão dos direitos disponíveis. Você pode estudar, adaptar, distribuir e comercializar cópias conforme a licença, preservando os avisos de copyright e permissão. O crédito visual no aplicativo original não é uma restrição adicional para forks.

Fontes e dependências mantêm suas licenças. Consulte **[NOTICE.md](NOTICE.md)**, **[CREDITS.md](CREDITS.md)** e **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)**. As artes têm origem em ferramentas de IA e curadoria humana; não se promete exclusividade jurídica sobre os resultados gerados.

Dizisso é um projeto independente inspirado em jogos de pistas e imagens, incluindo [Dixit, da Libellud](https://www.libellud.com/game/dixit/). Não é uma edição oficial e não tem vínculo ou endosso de seus autores ou editoras. Não foram usados scans das cartas oficiais.

Projeto pessoal fornecido **como está**, sem garantia de funcionamento contínuo ou suporte com prazo. Problemas e contribuições podem ser relatados no GitHub; falhas de segurança devem seguir **[SECURITY.md](SECURITY.md)**.

---

## Para quem quer olhar por dentro

### Tecnologia e estrutura

React + TypeScript + Vite. O build é estático; o motor de regras é separado da interface, da rede e do catálogo de cartas.

| Pasta | Responsabilidade |
|---|---|
| `src/engine/` | Estado, validação de ações, pontuação e linha do tempo da revelação. |
| `src/network/` | Descoberta da sala, criptografia, transporte, projeções privadas e retomada. |
| `src/components/` | Entrada, sala, cartas, carrossel, tabuleiro e manual. |
| `src/hooks/` | Relógio, som e carregamento/recuperação das imagens. |
| `src/styles/` | Estilos separados por área. |
| `public/assets/` | 120 cartas, tabuleiro, peão e avisos das fontes. |
| `scripts/` | Importação de cartas, licenças, validação de assets e testes de navegador. |

### Rodar e verificar

Requer **Node 22.12+** e npm. No seu ambiente de desenvolvimento:

```bash
git clone https://github.com/viniciusrp64/dizisso.git
cd dizisso
npm ci
npm run check
node scripts/check-assets.mjs
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run dev` abre o Vite em loopback, porta 4190. Os testes automatizados usam servidores e brokers descartáveis em portas efêmeras, encerrados ao final.

`npm run build` também gera os avisos de terceiros e copia licença/privacidade para o site publicado. Ao mudar dependências de produção, rode `npm run licenses` e inclua os arquivos atualizados no commit.

### Rede, criptografia e limites

MQTT sobre WebSocket TLS, sem WebRTC ou negociação ICE. Relays padrão:

- `wss://broker.emqx.io:8084/mqtt`
- `wss://test.mosquitto.org:8081/mqtt`

`VITE_RELAY_URLS` aceita uma lista separada por vírgulas de endpoints `wss://` para usar brokers próprios. A descoberta deriva chaves do código de sala com PBKDF2; cada aparelho negocia um canal AES-GCM com o organizador via ECDH P-256 e HKDF. O host continua sendo autoridade confiável, com acesso ao estado completo. Isso não é uma garantia de anonimato ou uma auditoria de segurança.

As projeções escondem mãos alheias, autoria da mesa e votos individuais até a etapa correta. Ações carregam identificadores, rodada e fase para evitar duplicação ou aplicação tardia. Mensagens de jogo não usam MQTT retain; o anúncio criptografado da sala usa retenção para descoberta. Essa escolha não controla os logs dos provedores.

Alguns identificadores técnicos da versão inicial foram mantidos para compatibilidade de salas e códigos. Dados locais são migrados uma vez para as chaves da marca nova. Detalhes: **[REDE.md](docs/REDE.md)** e **[ARQUITETURA.md](docs/ARQUITETURA.md)**.

O [plano de relay para crescimento](docs/RELAY-PRODUCAO.md) avalia provedores, WSS/443, permissões por sala, custos e migração. Ele não representa um serviço dedicado já implantado.

A publicação inclui uma [política de conteúdo (CSP)](docs/CSP.md) que limita recursos à origem do jogo e aos relays configurados. Limitações de CSP via meta e dos estilos dinâmicos estão documentadas.

### Testes, publicação e contribuição

Os testes unitários verificam regras, pontuação, conservação do baralho, projeções, criptografia, importação e apresentação. A campanha de navegador cobre 3 jogadores sem central, 10 com central, gestos, falha/recarga de imagem, reconexão, queda de relay, encerramento e revanche. Cenários automatizados não substituem testes com aparelhos físicos, Safari/iOS, redes diferentes ou leitura de TV a distância.

Branch → pull request → CI verde → merge na `main` → GitHub Actions publica o `dist/` no Pages. O caminho base é derivado do nome do repositório no CI; `VITE_BASE_PATH` permite configurá-lo para outra hospedagem. Não há servidor de aplicação do projeto para instalar.

Quer contribuir? Veja **[CONTRIBUTING.md](CONTRIBUTING.md)**. Para trocar o baralho, consulte **[ARTE.md](docs/ARTE.md)**. A conferência de preparação para compartilhar o repositório está em **[REVISAO-PUBLICACAO.md](docs/REVISAO-PUBLICACAO.md)**.
