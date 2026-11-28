# Entrelinhas

Uma pista. Muitas histórias. Jogo de associação de imagens para **3 a 10 pessoas**, cada uma no próprio celular. Site: **https://viniciusrp64.github.io/entrelinhas/**. Código-fonte em repositório privado.

Abra o jogo, escolha seu nome e crie uma sala. Compartilhe o link, QR ou código de oito caracteres. Quem criou a sala também joga. A TV é opcional: no menu **Outras formas de jogar**, um aparelho pode criar/entrar como tela central sem ocupar vaga.

O botão **Como jogar**, disponível no início, na sala de espera e pelo menu da partida, abre o manual completo para iniciantes: preparação, quantidade de cartas por grupo, rodada, pontuação, exemplo e dúvidas. Com três pessoas, somente os outros jogadores enviam duas cartas; de quatro a dez, cada pessoa envia uma.

Na mão e na votação, deslize para os lados ou use as setas. Toque na imagem para ampliar. Para enviar sua carta, arraste para cima ou use o botão. O narrador escreve uma pista antes de enviar. Com três pessoas, os outros escolhem duas cartas. Os votos são confirmados e secretos até a revelação.

Depois de todos votarem, os aparelhos mostram a carta certa e o tabuleiro. Os peões avançam casa a casa, agrupados por motivo. Ao terminar, qualquer participante pode continuar. A partida acaba ao atingir 30 casas; vence quem tiver mais, com empate compartilhado.

## Cartas

O jogo inclui **120 ilustrações definitivas**, fornecidas pelo dono e armazenadas em WebP. O baralho é finito e reutiliza o descarte quando necessário, sem gerar imagens durante as partidas. O tabuleiro e o peão têm arte original gerada e já estão integrados. [Prompt, nomes e importação](docs/ARTE.md).

## Desenvolvimento

Node 22.12+ e npm. Nesta máquina, leia `/home/rp/servidor/README.md`, `PORTAS.md` e `docs/PROGRESSO.md` antes de abrir serviços. A porta 4190 está reservada a este projeto, sempre em loopback.

```bash
# Entre no projeto e disponibilize o Node no shell.
cd /home/rp/projetos/entrelinhas
export PATH=$HOME/.local/node/bin:$PATH

# Instale exatamente as dependências versionadas.
npm ci

# Confira tipos, regras, privacidade e criptografia.
npm run check

# Valide assets e gere a versão estática.
node scripts/check-assets.mjs
npm run build

# Teste o jogo com navegadores e relays descartáveis em portas efêmeras.
npm run test:e2e
```

O teste de navegador usa Chromium do Playwright; fora desta máquina, instale com `npx playwright install chromium`. CI instala as bibliotecas de sistema no runner. A suíte completa joga com três pessoas sem central e dez com central, testa gestos, recarga/reconexão, derruba um relay e segue até o final e a revanche.

Para desenvolver visualmente, registre a porta 4190 como ativa em `PORTAS.md`, execute `npm run dev`, depois `/home/rp/servidor/bin/portas check`. Ao terminar, encerre somente o processo criado e devolva a porta a reservado. Não publique o Vite na rede.

## Organização e publicação

- [Arquitetura e pontos de alteração](docs/ARQUITETURA.md).
- [Rede, recuperação e dependências externas](docs/REDE.md).
- [Requisitos autorizados](docs/REQUISITOS.md) e [continuidade](docs/PROGRESSO.md).

PR para `main` → **Conferir jogo** verde → merge → **Publicar GitHub Pages**. Não faça push direto à main, não crie tags ou deploy manual no servidor. O jogo é estático; nenhum dado de produção do servidor é usado.

Regras de referência: [Dixit, Libellud](https://www.libellud.com/game/dixit/) e [manual oficial](https://cdn.svc.asmodee.net/production-libellud/uploads/2022/03/DIXIT_REFRESH_RULES_US-UK-AU_BD.pdf). Entrelinhas tem nome, interface e assets próprios.
Jogo de imaginação e associação de imagens para até 10 pessoas, cada uma no próprio celular.
