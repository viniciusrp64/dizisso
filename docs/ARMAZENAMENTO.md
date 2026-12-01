# Armazenamento e isolamento

A sessão e o snapshot do host incluem `retention.createdAt` e `retention.lastUsedAt` em milissegundos. A implementação está separada em `network/retention.ts`; `network/storage.ts` aplica a política aos registros de recuperação. Prazos: 7 dias de inatividade e 30 dias absolutos, inclusive no instante exato do limite. Datas inválidas ou muito à frente do relógio são rejeitadas. O relógio é o do aparelho, sem garantia contra alteração deliberada.

Leitura não renova um registro atual. A conexão confirmada renova a sessão; ações e persistência periódica do host renovam o snapshot. Expiração remove o registro nas duas marcas e não permite recriar o mesmo registro expirado. O estado em memória pode continuar com a aba aberta; aparece aviso se a retomada não puder ser salva. Sem navegador executando não existe cron de limpeza. Os dados não são criptografados em repouso.

Na primeira leitura atualizada, dados legados sem datas recebem uma única janela com início naquele momento, persistida também na cópia antiga. Isso preserva retomadas legítimas, sem inventar uma data histórica. Se a migração anterior estiver incompleta por quota, o slot legado existente pode ser atualizado. Se não houver espaço nem para gravar o prazo, o registro não permanece indefinidamente como dado sem idade: pode ser descartado. Um slot atual tem prioridade; uma cópia antiga nunca deve ressuscitar uma sessão descartada.

A limpeza varre apenas sessão e snapshots reconhecidos do jogo. O descarte de snapshot também remove sua preferência de tela. Preferências globais permanecem até exclusão explícita. **Apagar dados deste aparelho**, no início, confirma a perda de retomadas e remove todos os prefixos `dizisso.` e da marca anterior. Não usa `localStorage.clear()`. Um evento transitório de storage avisa as outras abas atuais para fechar a conexão, esvaziar filas e remover resíduos antes de novas gravações. Versões antigas precisam ser fechadas pelo usuário. Falha de permissão é informada; a interface não promete apagar os aparelhos de terceiros nem logs de provedores.

## Origem dedicada

`https://viniciusrp64.github.io/dizisso/` e outros caminhos sob o mesmo host compartilham a origem. A [política de mesma origem](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) usa protocolo, host e porta, não o caminho. Prefixos e CSP não separam o acesso ao armazenamento de páginas vizinhas. O risco inclui scripts de outras aplicações dessa origem, além de extensões e acesso ao perfil.

Recomendação: um subdomínio exclusivo com somente o jogo, HTTPS e política de conteúdo própria. O [GitHub Pages aceita domínio personalizado](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages); verificar a posse antes de configurar DNS/Pages e garantir que esse domínio não sirva outros projetos. Esta entrega não compra domínio, altera DNS ou muda o endereço atual.

Migração recomendada: terminar salas no endereço atual; avisar que a origem nova não verá sessões antigas; criar novas salas no endereço dedicado; compartilhar novos convites e oferecer limpeza no endereço antigo. Não exportar automaticamente snapshots/chaves por URL ou servidor. A indisponibilidade de retomada entre origens é uma escolha de isolamento documentada, não uma sincronização de conta.

## Testes

Testes unitários cobrem limite exato de expiração, atividade sem renovar idade absoluta, leitura sem renovação, migração única, quota, chaves/cópias antigas, armazenamento bloqueado e preservação de outras aplicações. Chromium local verifica expiração no início, cancelamento e confirmação de limpeza, uma segunda aba ativa encerrada e continuidade/retomada de uma partida normal. Nenhum snapshot real é incluído no repositório.
