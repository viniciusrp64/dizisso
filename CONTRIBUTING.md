# Contribuir com o Dizisso

[Read this in English](CONTRIBUTING.en.md)

Sugestões de acessibilidade, testes em aparelhos reais e melhorias na experiência são bem-vindas. Consulte o [Código de conduta](CODE_OF_CONDUCT.md) e use os [formulários de issues](https://github.com/viniciusrp64/dizisso/issues/new/choose). Para vulnerabilidades, siga [SECURITY.md](SECURITY.md). Abra uma issue descrevendo o comportamento observado, navegador/aparelho e passos para reproduzir, sem dados de jogadores reais. Antes de alterações grandes nas regras ou na rede, discuta a proposta.

Use uma branch e uma pull request, preenchendo o modelo de descrição disponível. Confira `npm run check`, `node scripts/check-assets.mjs`, `npm run build` e os testes de navegador adequados à mudança. O CI completo deve passar antes de merge. Não versionar `.env`, tokens, snapshots locais, logs de partida real ou imagens sem autorização de uso.

Ao alterar dependências de produção, rode `npm run licenses` e inclua os avisos atualizados. Preserve as licenças de terceiros. Suas contribuições próprias seguem a licença MIT do projeto; contribua somente com material que você tenha autorização para disponibilizar nesses termos.

Registre mudanças relevantes no [CHANGELOG.md](CHANGELOG.md).

Projeto pessoal, mantido conforme disponibilidade: não há obrigação de aceitar contribuições nem suporte com prazo.
