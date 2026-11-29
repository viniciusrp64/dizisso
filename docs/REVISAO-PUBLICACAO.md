# Preparação de publicação — Dizisso

Revisão iniciada em 28/11/2026. O responsável decide quando tornar o repositório público; este trabalho não altera a visibilidade.

## Histórico conferido

Antes do rebrand foram inspecionados **14 commits alcançáveis**, incluindo os heads das seis PRs anteriores, e **93 blobs de texto**. A varredura pesquisou padrões de tokens GitHub/OpenAI/AWS, blocos de chave privada, URLs com credenciais e caminhos tipicamente sensíveis. Nenhuma ocorrência foi encontrada nesses padrões, nem arquivos suspeitos de autenticação.

Isso é uma conferência limitada, não uma certificação de inexistência de segredos. Padrões desconhecidos, dados em imagens ou objetos não alcançáveis podem escapar. O histórico antigo conserva a marca inicial, caminhos locais e metadados de autoria de commits. Esses metadados podem ficar públicos ao abrir o repositório. Não houve force-push, remoção de autores ou reescrita de histórico.

## Licença e apresentação

MIT com copyright de Vinicius, avisos completos das dependências de produção, fontes OFL e esclarecimento sobre artes geradas com IA. Nenhuma licença promete exclusividade sobre resultados de IA, liberação de marcas ou imunidade jurídica. Crédito visível com link ao GitHub não adiciona condição incompatível com MIT.

## Privacidade

README, PRIVACY e tela Sobre descrevem armazenamento local, host confiável e metadados de hospedagem/relays. O projeto não usa analytics nem banco próprio de jogadores; não se afirma que nada é armazenado ou transmitido. Arquivos locais de teste, snapshots, originais de upload e automações privadas ficam fora do Git.

## Validação de entrega

A primeira passagem cobre identidade, interface, documentação e licenças. A segunda confere referências, links, retomada, dados de exemplo e testes. Uma revisão independente é solicitada após essas passagens. CI e publicação devem ficar verdes antes da entrega; o resultado final fica no registro de continuidade do ambiente mantenedor.

## Duas passagens concluídas

1. Identidade em títulos, cabeçalho, tabuleiro, verso, favicon, manual e metadados; créditos discretos e tela Sobre. MIT padrão, escopo das artes/fontes e avisos de 50 pacotes de produção. README organizado do uso à parte técnica.
2. Referências restantes revisadas: marca antiga apenas em protocolo, compatibilidade e fixtures. Caminhos de manutenção removidos da documentação de uso e fallback de navegador tornado portátil. Links locais e quatro capturas atuais conferidos. Migração com snapshot de host real de teste preservou retomada; a marcação de migração impede restaurar sessão antiga após saída.

44 testes/typecheck, assets, build e sessões locais de 3 e 10 jogadores (duas rodadas cada) passaram. Campanhas cobriram central, gestos, imagem com erro/recarga, reconexão, migração do host e queda do relay primário. Screenshots usam jogadores fictícios. Revisão independente final executada: não encontrou outros bloqueios de marca/licenças/documentação. Identificou a borda de quota descrita abaixo, corrigida com dois testes adicionais (46 testes/typecheck passaram). O revisor repetiu os dois casos com armazenamento limitado e aprovou a correção, sem achados materiais pendentes. Resultados finais de CI e publicação são rastreados na [PR #7](https://github.com/viniciusrp64/dizisso/pull/7) e nos workflows do repositório; a visibilidade deve permanecer privada até decisão do dono.

### Retomada com armazenamento cheio

Se a migração não terminar por falta de espaço, a leitura pode usar os dados legados e a gravação pode substituir o slot antigo em vez de exigir uma segunda cópia completa. Dados novos têm prioridade. A saída explícita que descarta a sessão remove as chaves nova e antiga de sessão, impedindo sua restauração mesmo se o marcador não pôde ser salvo. Preferências e snapshots permanecem sujeitos à capacidade do navegador; nenhuma migração promete espaço ilimitado.
