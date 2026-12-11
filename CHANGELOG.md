# Changelog

Mudanças relevantes do Dizisso serão registradas aqui. O projeto utiliza numeração de versões no formato major.minor.patch.

## Não publicado

### Adicionado

- As opções da partida permitem desligar a vibração e salvam a preferência neste navegador (#51).

### Corrigido

- Cliques e toques no espaçamento interno dos modais não os fecham mais; o fundo externo, Escape e o botão de fechar continuam funcionando (#41).
- Pistas têm a mesma limpeza de texto dos nomes. Os limites preservam grafemas e a sala recusa nomes repetidos, mesmo com acentos ou caixa diferentes (#34).

### Segurança

- CSP no build publicado, com origens de recursos/conexões restritas e configuração de relays validada; testes de bloqueio e de violações inesperadas (#19).

- Sessões/snapshots com expiração de 7 dias sem uso ou 30 dias de idade; limpeza explícita no início, cópias legadas e fechamento de outras abas atuais (#18).

- Convites vinculados à identidade do organizador, desafios frescos na negociação e proteção contra replay no protocolo v2; código/snapshots preservados, recarga de todos os aparelhos necessária (#16).

- Limites de payloads, filas, negociações, deduplicação e publicação MQTT, com validação de mensagens e recuperação após tráfego inválido (#15).

### Manutenção

- Avaliação dos relays públicos, plano de transporte dedicado e ensaio isolado de queda/recuperação dos dois caminhos (#17).

- Instruções de agentes e continuidade de manutenção removidas do versionamento; configuração de manutenção permanece local.

- Estrutura de governança para contribuições: código de conduta, formulários de issues e modelo de pull request.
- Documentação preparada para contribuições externas.

### Experiência de uso

- Avisos consecutivos não somem antes da hora; o aviso de cópia manual também desaparece (#40).

## 1.0.0 — versão inicial (versão declarada no package.json)

### Adicionado

- Jogo de associação de imagens para 3 a 10 participantes, com regras e pontuação próprias.
- Baralho com 120 ilustrações estáticas, tabuleiro e peões.
- Salas por código, link e QR Code, com central opcional para TV ou computador.
- Escolha exclusiva de cores no lobby, gestos de navegação e manual integrado.
- Reconexão e retomada de sessões no armazenamento local.
- Publicação via GitHub Pages, documentação de arquitetura, privacidade, segurança e licenciamento.

### Corrigido

- Recuperação de imagens sem substituição das cartas e melhorias na apresentação da revelação.
- Tratamento de disputas simultâneas pela cor do peão e persistência do aviso de conflito.
- Compatibilidade de retomada durante a migração da marca para Dizisso.

### Segurança

- Transporte WSS/MQTT e canais individuais criptografados, conforme as limitações descritas em SECURITY.md.
- Workflows com permissões mínimas, actions diretas fixadas por SHA e Dependabot configurado.

Este registro descreve a versão existente no código; não representa a criação de uma tag ou GitHub Release.
