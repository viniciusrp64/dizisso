# Contribuir com o Dizisso

Sugestões de acessibilidade, testes em aparelhos reais e melhorias na experiência são bem-vindas. Abra uma issue descrevendo o comportamento observado, navegador/aparelho e passos para reproduzir, sem dados de jogadores reais. Antes de alterações grandes nas regras ou na rede, discuta a proposta.

Use uma branch e uma pull request. Confira `npm run check`, `node scripts/check-assets.mjs`, `npm run build` e os testes de navegador adequados à mudança. O CI completo deve passar antes de merge. Não versionar `.env`, tokens, snapshots locais, logs de partida real ou imagens sem autorização de uso.

Ao alterar dependências de produção, rode `npm run licenses` e inclua os avisos atualizados. Preserve as licenças de terceiros. Suas contribuições próprias seguem a licença MIT do projeto; contribua somente com material que você tenha autorização para disponibilizar nesses termos.

Projeto pessoal, mantido conforme disponibilidade: não há obrigação de aceitar contribuições nem suporte com prazo.
