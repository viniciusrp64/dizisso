# Segurança

[Read this in English](SECURITY.en.md)

Relatos são bem-vindos, sem prazo garantido de resposta. Este projeto pessoal não passou por auditoria independente de segurança e não deve ser usado para transmitir informações sensíveis.

Se a opção **Security → Report a vulnerability** estiver disponível no GitHub, use o relato privado. Caso contrário, abra uma issue apenas pedindo um canal privado, sem detalhes de exploração ou dados pessoais, e aguarde o responsável indicar esse canal. Não publique tokens, snapshots de `localStorage`, chaves, códigos de salas em uso ou dados de terceiros.

Teste somente em salas suas, com participantes que autorizaram o teste. Não sobrecarregue os brokers públicos. O organizador é uma autoridade confiável por desenho; o jogo não tenta esconder dele as mãos que ele próprio distribui.

As dependências são fixadas pelo lockfile e verificadas por CI. Criptografia de mensagens não equivale a garantia contra falhas de cliente, engenharia social, extensões maliciosas ou acesso físico ao aparelho. Veja [PRIVACY.md](PRIVACY.md).

O [modelo de confiança e identidade](docs/IDENTIDADE.md) descreve a vinculação dos convites ao host, confiança no primeiro contato, proteção de sessões e limites de disponibilidade.

O build publicado aplica [CSP via meta](docs/CSP.md). Ela complementa as validações e não oferece isolamento de armazenamento entre páginas da mesma origem.
