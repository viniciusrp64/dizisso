# Privacidade do Dizisso

Atualizado em 01/12/2026. Responsável pelo projeto pessoal: [Vinicius](https://github.com/viniciusrp64).

## Em linguagem simples

O Dizisso não pede conta, e-mail ou telefone. Não tem anúncios, analytics, rastreadores ou banco de dados próprio de jogadores. O responsável não recebe automaticamente um histórico das partidas. **Isso não significa ausência de armazenamento ou de transmissão de dados.**

O apelido escolhido, pistas, jogadas e pontuação são dados da partida e são transmitidos para os aparelhos participantes conforme a etapa. Use um apelido e evite informações pessoais nas pistas. Quem organiza a sala mantém o estado completo no navegador e deve ser alguém de confiança.

## O que fica no aparelho

O `localStorage` guarda sua sessão (apelido, código da sala, identificadores, identificação da chave do organizador e token de retomada), preferências de som/tela e, no organizador, o estado completo da partida, mãos, votos e chaves criptográficas exportadas para retomada. Esses dados não são um cofre criptografado em repouso: pessoas ou programas com acesso ao perfil do navegador podem lê-los.

Sessões e snapshots têm limite de **7 dias sem uso ou 30 dias desde a criação**, o que ocorrer primeiro. Confirmar a conexão/jogar renova a atividade; abrir a página para consultar não prolonga o prazo. Registros vencidos e suas chaves/cópias antigas são removidos quando o jogo abre, tenta retomar ou volta a gravar. A limpeza não executa com o navegador fechado. Uma partida ainda aberta pode continuar em memória, mas um registro que atingiu o limite absoluto não é recriado para retomada. Preferências de som/tela permanecem até remoção explícita, exceto a preferência de tela associada a um snapshot descartado.

Dados antigos sem datas recebem uma única janela de migração a partir da primeira leitura atualizada, alinhada nas cópias das duas marcas; não é possível saber retroativamente quando foram criados. Se nem o registro do prazo couber no armazenamento, a retomada antiga pode ficar indisponível. Os dados não são exportados para outro servidor nessa migração.

Na tela inicial, **Apagar dados deste aparelho** pede confirmação e remove sessões, todos os snapshots/chaves e preferências do Dizisso e da marca anterior neste perfil. Abas com a versão atual recebem o aviso e encerram a conexão para evitar novas gravações. Feche abas de versões antigas antes de apagar. A limpeza é restrita aos prefixos do jogo, preservando dados de outras aplicações. O navegador também oferece exclusão dos dados deste site, que pode afetar outras páginas da mesma origem. A remoção não apaga capturas/cópias em aparelhos dos amigos nem registros dos provedores. Limpar os dados do organizador impede recuperar aquela sala.

O rebrand migra dados locais da marca anterior para preservar retomadas, mantendo cópias de compatibilidade sujeitas ao mesmo prazo e à mesma limpeza. Nenhum dado dessa migração é enviado a um servidor adicional.

## O que passa pela rede

- **GitHub Pages** entrega HTML, código, fontes e imagens. O GitHub recebe informações técnicas das requisições, como IP, conforme sua [política de privacidade](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- **EMQX e Mosquitto** são os relays públicos padrão. Eles transportam mensagens criptografadas e recebem metadados de conexão, como IP, identificador MQTT aleatório, horários e tópicos opacos. Não controlamos seus registros operacionais nem seus prazos de retenção.
- O aplicativo envia os dados de jogo sem a opção MQTT `retain`; apenas o anúncio criptografado da sala usa retenção para descoberta. Mensagens não retidas ainda passam pela memória e pela infraestrutura dos serviços: isso não constitui promessa de que o provedor nunca registre tráfego.
- Visitantes que configurarem outro relay ou outra hospedagem estarão sujeitos às práticas desses provedores. Forks podem alterar o comportamento; esta descrição corresponde ao código original.

As fontes e ilustrações são servidas pela mesma hospedagem, sem CDN de fontes, API de IA ou geração de imagens em tempo de jogo. Links externos de créditos/documentação são abertos por escolha do visitante.

O som opcional usa Web Audio, e a leitura dos movimentos na central usa a síntese de voz do navegador/sistema. Disponibilidade e eventual processamento por um serviço de voz dependem do aparelho; o código do jogo não envia áudio a uma API própria.

## Limites da proteção

TLS protege os canais de transporte. O aplicativo usa AES-GCM e canais individuais negociados com ECDH/HKDF; o código da sala participa da descoberta via PBKDF2. O host recebe o estado completo. Conhecer o convite permite tentar entrar como participante ou tela central conforme as regras da sala. Criptografia não garante anonimato, proteção contra o próprio host, contra aparelho comprometido ou auditoria independente de segurança.

Links e QR incluem a identificação SHA-256 da chave do organizador no fragmento da URL, sem envio desse fragmento ao servidor HTTP. A identificação é persistida na sessão após confirmação criptográfica; uma identidade diferente é recusada. Entradas somente pelo código e sessões antigas sem identificação usam confiança no primeiro contato e não comprovam externamente quem deveria ser o organizador. Veja o [modelo de confiança](docs/IDENTIDADE.md).

A disponibilidade depende da internet, do organizador e dos relays. O projeto não oferece SLA. O transporte público atual é experimental; o [plano para relay dedicado](docs/RELAY-PRODUCAO.md) não está implantado. Uma futura implantação deverá atualizar provedores e retenção nesta política. Relatos de segurança devem seguir [SECURITY.md](SECURITY.md), sem divulgar tokens, snapshots ou dados de jogadores em público.

### Retomada com armazenamento cheio

Se a migração não terminar por falta de espaço, a leitura pode usar os dados legados e a gravação pode substituir o slot antigo em vez de exigir uma segunda cópia completa. Dados novos têm prioridade. A saída explícita que descarta a sessão remove as chaves nova e antiga de sessão, impedindo sua restauração mesmo se o marcador não pôde ser salvo. Preferências e snapshots permanecem sujeitos à capacidade do navegador; nenhuma migração promete espaço ilimitado.

## Isolamento da origem

O endereço atual `viniciusrp64.github.io/dizisso/` compartilha a origem com outras páginas HTTPS sob `viniciusrp64.github.io`. Caminhos diferentes e prefixos de chaves evitam colisões acidentais, mas **não são uma barreira de segurança**: scripts executados na mesma origem podem ler esse localStorage. A política de conteúdo de uma página não isola o armazenamento das outras.

Recomenda-se um domínio/subdomínio exclusivo do jogo antes de hospedar aplicações de confiança diferente nessa origem. A mudança exige configurar/verificar o domínio e HTTPS no Pages. Nenhum domínio foi contratado/configurado nesta entrega; os dados não migram entre origens automaticamente. Para evitar transportar chaves, terminar partidas no endereço antigo e criar novas no endereço dedicado é o caminho recomendado. Veja [armazenamento e isolamento](docs/ARMAZENAMENTO.md).
