# Identidade e sessões de rede

## Para quem joga

Prefira o **link ou QR enviado diretamente pelo organizador**. Eles incluem a impressão SHA-256 da chave pública da sala no fragmento do endereço (`#host=…`), que não faz parte da requisição HTTP ao Pages. O navegador guarda essa identificação junto da sessão. Uma chave diferente não substitui automaticamente a identidade conhecida.

Entrar digitando apenas o código continua possível. Nesse caso a primeira conexão usa confiança no primeiro contato (TOFU): a identidade é guardada após a confirmação criptográfica, mas não há uma referência externa que prove quem era o organizador esperado. Sessões antigas sem identificação também têm essa limitação na primeira conexão atualizada. O código e os convites devem ser compartilhados em canal de confiança.

Recarregar o organizador preserva sua chave salva e os lugares dos participantes. Transferir a autoridade para outra chave/aparelho não é suportado: crie uma nova sala. O organizador continua sendo uma pessoa de confiança, com acesso ao estado completo do jogo.

## Protocolo v2

O anúncio protegido pelo código é uma indicação de onde iniciar a negociação, não uma autorização para trocar a autoridade ativa. O cliente compara a chave candidata com a identificação do convite/sessão. Envia um nonce novo por tentativa e sua chave pública ECDH; o organizador comprova a posse da chave privada esperada por uma resposta AES-GCM ligada à época, tópico e nonce. A resposta fornece também um desafio aleatório do host. Ambos derivam um canal individual HKDF incluindo esses valores. Tokens e jogadas só são enviados após essa confirmação.

Cada instância restaurada usa identidade efêmera nova no cliente e negocia outro canal; o organizador mantém a identidade persistente, mas cria uma época nova. O token individual autentica o lugar no mapa do host, vinculado ao identificador do cliente. Um token desconhecido não cria um lugar novo; repetir login no mesmo canal é idempotente. Anúncios candidatos não apagam a conexão ativa enquanto a nova negociação não for comprovada.

Mensagens do canal autenticam tópico/direção, época, nonce e contador na AAD do AES-GCM. Cada sentido tem contador próprio; uma janela de 128 sequências admite pequeno reordenamento entre relays e rejeita duplicatas/valores antigos. Só uma mensagem que passa a autenticação criptográfica avança a janela. Chaves novas por negociação impedem reutilizar mensagens de canais anteriores. IDs de ações continuam oferecendo idempotência nas retransmissões legítimas, que usam novas sequências de canal. Projeções não podem reduzir a revisão já exibida, inclusive durante reconexões.

O namespace histórico continua técnico; a versão de rede passa para `v2`. Códigos e snapshots locais são preservados, mas todos os aparelhos da sala precisam recarregar a página para usar a mesma versão. Não há downgrade automático para v1. A migração de armazenamento permanece independente do protocolo de rede.

## Garantias e limites

A proteção pressupõe que o link inicial e o código chegam do organizador por um canal confiável, que o JavaScript servido é íntegro e que o perfil do navegador não foi comprometido. Ela não impede que alguém com acesso ao código perturbe os tópicos públicos, que provedores interrompam o transporte, ou que o próprio host altere o jogo. Não há garantia de disponibilidade, anonimato ou segurança em repouso; extensões, XSS e outros scripts da mesma origem podem acessar o armazenamento local.

Os testes usam dados fictícios e relays locais/simulados: confirmação da chave, restauração das duas pontas, tokens incorretos, mensagens duplicadas, metadados adulterados e continuidade de ações válidas. Eles não equivalem a uma auditoria criptográfica independente. Relatos sensíveis seguem [SECURITY.md](../SECURITY.md).
