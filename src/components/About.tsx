import { asset } from "../cards";
import { Modal } from "./Modal";
export function About({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Sobre o Dizisso" onClose={onClose}>
      <div className="about-content">
        <p>
          Uma pista. Muitas histórias. Um jogo gratuito de imaginação para
          reunir de 3 a 10 pessoas.
        </p>
        <p>
          Concepção, desenvolvimento e curadoria por{" "}
          <a
            href="https://github.com/viniciusrp64"
            target="_blank"
            rel="noopener noreferrer"
          >
            <strong>Vinicius</strong>
          </a>
          , com auxílio de ferramentas de IA.
        </p>
        <h3>Seu aparelho guarda seu lugar</h3>
        <p>
          Não há cadastro, anúncios, analytics ou banco de dados próprio de
          jogadores. O navegador salva sua sessão, preferências e, no aparelho
          organizador, o estado da partida e as chaves de retomada. Limpar os
          dados do site apaga essa recuperação local. Sessões e salas salvas
          expiram após 7 dias sem uso ou 30 dias de existência; a limpeza
          acontece ao abrir, retomar ou salvar. A tela inicial também permite
          apagar os dados deste aparelho com confirmação.
        </p>
        <p>
          O GitHub Pages entrega o site. Mensagens criptografadas passam por
          relays públicos EMQX e Mosquitto; esses serviços recebem dados
          técnicos de conexão, como IP. O organizador mantém a partida e precisa
          ficar com o jogo aberto. Evite informações pessoais nas pistas.
        </p>
        <h3>Um projeto para compartilhar</h3>
        <p>
          Código e materiais próprios sob licença MIT, na medida dos direitos
          disponíveis; fontes e dependências mantêm suas licenças. Projeto
          pessoal fornecido como está, sem garantia ou suporte com prazo. A MIT
          permite reutilização comercial e exige preservar os avisos legais nas
          cópias.
        </p>
        <p>
          Inspirado na dinâmica de jogos de pistas e imagens, incluindo Dixit.
          Projeto independente, sem vínculo ou endosso de seus autores ou
          editoras.
        </p>
        <nav aria-label="Links do projeto" className="about-links">
          <a
            href="https://github.com/viniciusrp64/dizisso"
            target="_blank"
            rel="noopener noreferrer"
          >
            Código e documentação
          </a>
          <a
            href={asset("legal/LICENSE.txt")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Licença MIT
          </a>
          <a
            href={asset("legal/THIRD_PARTY_NOTICES.txt")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Licenças de terceiros
          </a>
          <a
            href={asset("legal/PRIVACY.txt")}
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacidade completa
          </a>
        </nav>
      </div>
    </Modal>
  );
}
