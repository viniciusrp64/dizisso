import { useId, useRef } from "react";
import { Icon } from "./Icon";

export function Rules({ onClose }: { onClose?: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const sectionId = (name: string) => `${prefix}-manual-${name}`;
  const jump = (name: string) => {
    const heading = document.getElementById(sectionId(name));
    heading?.scrollIntoView({ block: "start", behavior: "instant" });
    heading?.focus({ preventScroll: true });
  };
  return (
    <div className="rules-content manual-content" ref={root}>
      <p className="lead">
        Uma pista. Muitas interpretações. Qual era a carta do narrador?
      </p>
      <p>
        Dizisso é um jogo de imaginação para <strong>3 a 10 pessoas</strong>.
        Cada participante joga com suas próprias cartas no celular e tem um peão
        de uma cor. Uma pessoa dá uma pista; as outras tentam descobrir a imagem
        que a inspirou, enquanto oferecem cartas capazes de confundir o grupo.
      </p>
      <nav className="manual-nav" aria-label="Índice do manual">
        <button onClick={() => jump("cartas")}>Quantas cartas?</button>
        <button onClick={() => jump("rodada")}>Passo a passo</button>
        <button onClick={() => jump("pontos")}>Pontuação</button>
        <button onClick={() => jump("exemplo")}>Uma rodada de exemplo</button>
        <button onClick={() => jump("duvidas")}>Dúvidas e controles</button>
      </nav>

      <section className="manual-section">
        <h3>1. O objetivo</h3>
        <p>
          Avance pelo tabuleiro ganhando pontos com boas pistas, bons palpites e
          cartas que atraiam votos. <strong>Um ponto vale uma casa.</strong>
          Quando alguém alcançar 30 pontos, terminamos a pontuação daquela
          rodada e vence quem tiver a maior pontuação.
        </p>
        <p>
          Na vez de narrar, seu desafio é fazer{" "}
          <strong>pelo menos uma pessoa, mas não todas</strong>, encontrar sua
          carta. Uma pista óbvia demais ou difícil demais deixa o narrador sem
          pontos.
        </p>
      </section>

      <section className="manual-section">
        <h3>2. Prepare a turma</h3>
        <ol>
          <li>Uma pessoa cria a sala e compartilha o link, QR ou código.</li>
          <li>Cada jogador entra pelo próprio celular e escolhe seu nome.</li>
          <li>
            Com todos presentes, quem criou a sala toca em{" "}
            <strong>Começar a partida</strong>.
          </li>
        </ol>
        <p>
          Na sala de espera, cada pessoa pode escolher a cor do seu peão entre
          as cores livres. Ninguém pode usar a mesma cor; se duas pessoas
          escolherem juntas, a primeira confirmação fica com ela. Quem não
          trocar mantém a cor inicial. O jogo distribui as cartas e sorteia o
          primeiro narrador. Depois, a vez de narrar segue a ordem dos jogadores
          da sala. Quem criou a sala também pode jogar e não é um narrador
          permanente.
        </p>
        <p>
          Uma TV é opcional. Para usá-la sem ocupar vaga, abra{" "}
          <strong>Outras formas de jogar</strong> na tela inicial e ative{" "}
          <strong>Usar como tela central</strong>. Também é possível copiar um{" "}
          <strong>Link para uma TV</strong> pelo menu da partida. Todos precisam
          de internet.
        </p>
      </section>

      <section className="manual-section">
        <h3 id={sectionId("cartas")} tabIndex={-1}>
          3. Quantas cartas cada um joga?
        </h3>
        <div
          className="manual-table-scroll"
          role="region"
          aria-label="Quantidade de cartas por tamanho de grupo"
          tabIndex={0}
        >
          <table className="manual-table">
            <thead>
              <tr>
                <th scope="col">Regra</th>
                <th scope="col">3 pessoas</th>
                <th scope="col">4 a 10 pessoas</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Cartas na mão</th>
                <td>7</td>
                <td>6</td>
              </tr>
              <tr>
                <th scope="row">Narrador envia</th>
                <td>1</td>
                <td>1</td>
              </tr>
              <tr>
                <th scope="row">Cada outro envia</th>
                <td>
                  <strong>2</strong>
                </td>
                <td>
                  <strong>1</strong>
                </td>
              </tr>
              <tr>
                <th scope="row">Cartas na mesa</th>
                <td>5</td>
                <td>Uma por pessoa</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="manual-callout">
          <Icon name="cards" />
          <p>
            <strong>Duas cartas só quando há exatamente três jogadores.</strong>{" "}
            É uma exceção para a votação ter cinco opções. Com quatro pessoas
            são quatro cartas na mesa; com seis, seis; com dez, dez.
          </p>
        </div>
        <p>
          O narrador sempre envia uma carta. Cada outra pessoa sempre tem
          <strong> um único voto</strong>, mesmo quando enviou duas cartas.
        </p>
      </section>

      <section className="manual-section">
        <h3 id={sectionId("rodada")} tabIndex={-1}>
          4. Uma rodada, passo a passo
        </h3>
        <ol className="manual-round">
          <li>
            <h4>O narrador escolhe uma imagem e escreve uma pista</h4>
            <p>
              Olhe sua mão em segredo. Escolha uma carta e escreva uma palavra,
              frase ou referência que ela inspire. Confirme em{" "}
              <strong>Enviar carta e pista</strong>, ou arraste a carta para
              cima depois de escrever. A pista aparece para todos; a carta
              continua escondida.
            </p>
            <p>
              Você pode também ler a pista em voz alta. Não mostre sua carta nem
              explique os detalhes que entregariam a resposta.
            </p>
          </li>
          <li>
            <h4>Os demais escolhem cartas que combinem com a pista</h4>
            <p>
              Cada pessoa procura, na própria mão, uma imagem que também poderia
              ter inspirado aquela pista. O objetivo é atrair votos para sua
              carta. Envie uma carta; se houver exatamente três jogadores,
              escolha duas cartas diferentes.
            </p>
            <p>
              Com três pessoas, a primeira escolha fica marcada. Você pode
              desmarcá-la antes de escolher a segunda; ao completar as duas, o
              par é enviado. Os outros não veem quem enviou cada imagem.
            </p>
          </li>
          <li>
            <h4>O jogo embaralha e numera as cartas</h4>
            <p>
              Quando todos enviarem, as imagens aparecem numa ordem aleatória,
              numeradas de 1 até a quantidade de cartas da mesa. A ordem e os
              números são iguais para todos os aparelhos.
            </p>
          </li>
          <li>
            <h4>Todo mundo, exceto o narrador, vota</h4>
            <p>
              Deslize entre as imagens, procure a que acredita ser a do narrador
              e confirme no botão <strong>Votar na carta…</strong>. Você não
              pode votar em uma carta que você mesmo enviou. Com três jogadores,
              essa proibição vale para as suas duas cartas.
            </p>
            <p>
              Você vota uma vez. O voto confirmado não pode ser trocado e fica
              secreto até todos votarem. Não anuncie seu voto antes da
              revelação.
            </p>
          </li>
          <li>
            <h4>Vejam a revelação e os movimentos</h4>
            <p>
              A carta do narrador recebe destaque nos aparelhos de todos.
              Depois, os peões avançam com o nome de cada jogador e o motivo dos
              pontos. Pessoas que ganharam a mesma quantidade pelo mesmo motivo
              podem caminhar juntas. O jogo faz a contagem automaticamente.
            </p>
          </li>
          <li>
            <h4>Uma nova pessoa conta a próxima história</h4>
            <p>
              Ao terminar a animação, quem criou a sala pode tocar em{" "}
              <strong>Próxima história</strong>. As cartas usadas vão para o
              descarte. Vocês mantêm as cartas não utilizadas e compram apenas o
              necessário para voltar a seis cartas na mão, ou sete com três
              jogadores. A vez de narrar passa para a próxima pessoa.
            </p>
          </li>
        </ol>
      </section>

      <section className="manual-section">
        <h3 id={sectionId("pontos")} tabIndex={-1}>
          5. Como ganhar pontos
        </h3>
        <p>
          Primeiro, confira quantas pessoas encontraram a carta do narrador:
        </p>
        <div
          className="manual-table-scroll"
          role="region"
          aria-label="Pontuação da rodada"
          tabIndex={0}
        >
          <table className="manual-table">
            <thead>
              <tr>
                <th scope="col">Resultado da votação</th>
                <th scope="col">Pontos básicos</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Alguns acertam, mas não todos</th>
                <td>
                  Narrador: <strong>3</strong>. Cada pessoa que acertou:{" "}
                  <strong>3</strong>. Quem errou: <strong>0</strong>.
                </td>
              </tr>
              <tr>
                <th scope="row">Todos acertam</th>
                <td>
                  Narrador: <strong>0</strong>. Cada outra pessoa:{" "}
                  <strong>2</strong>.
                </td>
              </tr>
              <tr>
                <th scope="row">Ninguém acerta</th>
                <td>
                  Narrador: <strong>0</strong>. Cada outra pessoa:{" "}
                  <strong>2</strong>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="manual-callout">
          <Icon name="sparkle" />
          <p>
            <strong>Some os bônus:</strong> cada pessoa, exceto o narrador,
            ganha mais{" "}
            <strong>1 ponto por voto recebido na própria carta</strong>. Isso
            vale mesmo quando ela errou ou ninguém acertou a carta do narrador.
            Com três jogadores, contam os votos recebidos em qualquer uma das
            suas duas cartas.
          </p>
        </div>
        <p>
          Quando todos acertam, todos os votos foram para o narrador e não há
          bônus nas outras cartas. O narrador nunca recebe bônus por votos: sua
          pontuação vem da regra de acertarem alguns, mas não todos.
        </p>
      </section>

      <section className="manual-section">
        <h3 id={sectionId("exemplo")} tabIndex={-1}>
          6. Uma rodada de exemplo
        </h3>
        <p>
          Imagine uma partida com{" "}
          <strong>Vinicius, João, Maria, Bia e Luiz</strong>:
        </p>
        <ol>
          <li>
            Vinicius é o narrador. Escolhe uma imagem de um barco nas nuvens e
            escreve a pista <strong>“Hora de partir”</strong>.
          </li>
          <li>
            João, Maria, Bia e Luiz enviam uma carta cada, tentando combinar com
            a pista. A mesa fica com <strong>cinco cartas</strong>.
          </li>
          <li>
            João e Maria votam na carta de Vinicius. Bia vota na carta de João.
            Luiz vota na carta de Bia.
          </li>
          <li>
            Alguns acertaram, mas não todos. Vinicius, João e Maria ganham 3
            pontos cada. João e Bia também recebem um bônus de 1 ponto pelo voto
            em suas cartas.
          </li>
        </ol>
        <div
          className="manual-table-scroll"
          role="region"
          aria-label="Pontos no exemplo"
          tabIndex={0}
        >
          <table className="manual-table">
            <thead>
              <tr>
                <th scope="col">Jogador</th>
                <th scope="col">Motivo</th>
                <th scope="col">Avança</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Vinicius</th>
                <td>Pista na medida</td>
                <td>3 casas</td>
              </tr>
              <tr>
                <th scope="row">João</th>
                <td>Acerto (3) + voto recebido (1)</td>
                <td>4 casas</td>
              </tr>
              <tr>
                <th scope="row">Maria</th>
                <td>Acerto</td>
                <td>3 casas</td>
              </tr>
              <tr>
                <th scope="row">Bia</th>
                <td>Voto recebido, apesar de errar</td>
                <td>1 casa</td>
              </tr>
              <tr>
                <th scope="row">Luiz</th>
                <td>Errou e não recebeu votos</td>
                <td>0 casas</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Na animação, João pode andar três casas pelo acerto e, depois, mais
          uma pelo voto recebido. A soma continua sendo quatro.
        </p>
      </section>

      <section className="manual-section">
        <h3>7. O fim da partida</h3>
        <p>
          Quando alguém alcançar ou ultrapassar <strong>30 pontos</strong>,
          conte todos os pontos e bônus da rodada antes de decidir o vencedor.
          Quem terminar com a maior pontuação vence. Por exemplo: se João ficar
          com 30 e Maria com 32, Maria vence.
        </p>
        <p>
          Se duas ou mais pessoas empatarem na maior pontuação, elas
          compartilham a vitória. No final, quem criou a sala pode preparar uma
          revanche; os pontos voltam a zero e a turma permanece na sala.
        </p>
      </section>

      <section className="manual-section">
        <h3 id={sectionId("duvidas")} tabIndex={-1}>
          8. Controles, dicas e dúvidas
        </h3>
        <dl className="manual-questions">
          <dt>Como vejo e envio minhas cartas?</dt>
          <dd>
            Deslize para os lados ou use as setas. Tocar na imagem amplia;
            arrastar para cima ou usar o botão envia. No seu turno de narrador,
            escreva a pista antes. Depois de enviadas, as cartas não podem ser
            trocadas.
          </dd>
          <dt>Como faço uma boa pista?</dt>
          <dd>
            Pense numa emoção, lembrança, expressão ou referência. “Saudade”
            pode abrir várias interpretações; descrever exatamente cada objeto
            da imagem pode entregar a resposta. Uma referência que ninguém
            conhece também dificulta demais. A graça está no meio-termo.
          </dd>
          <dt>Posso ver o tabuleiro sem uma TV?</dt>
          <dd>
            Sim. Use <strong>Ver tabuleiro</strong> no cabeçalho a qualquer
            momento. Cada celular tem a experiência completa. A central serve
            para compartilhar a vista do tabuleiro e não precisa participar como
            jogador.
          </dd>
          <dt>As cartas acabam? Uma imagem pode voltar?</dt>
          <dd>
            O baralho tem 120 cartas. Quando o monte de compra acaba, o jogo
            embaralha o descarte para continuar. Imagens já usadas podem voltar
            mais adiante; cartas que ainda estão em uma mão ou na mesa não
            entram nesse embaralhamento.
          </dd>
          <dt>Há limite de tempo ou posso olhar a mão dos outros?</dt>
          <dd>
            Não há contagem regressiva para escolher ou votar. Pense com calma e
            mantenha sua mão em segredo. A sala aguarda os envios e os votos
            necessários antes de avançar.
          </dd>
          <dt>O narrador pode ver as cartas durante a votação?</dt>
          <dd>
            Sim. Pode navegar e ampliar todas as cartas, mas não vota nem vê os
            votos antes da revelação.
          </dd>
          <dt>E se alguém precisar sair?</dt>
          <dd>
            Quem criou a sala pode retirar a pessoa pelo menu. A rodada ainda
            não pontuada é cancelada sem pontos e a vez passa para a próxima
            pessoa. Pontos já revelados são mantidos; espere a animação terminar
            para retirar alguém. Com três pessoas, a próxima rodada usa sete
            cartas em mão e dois envios dos não narradores. Se restarem menos de
            três, a partida termina sem vencedor. O organizador precisa manter o
            aparelho na sala.
          </dd>
          <dt>E se uma imagem não carregar?</dt>
          <dd>
            Toque em <strong>Recarregar imagem</strong> na própria carta. Você
            poderá enviar ou votar quando a imagem escolhida estiver pronta; a
            recarga mantém a mesma carta.
          </dd>
          <dt>E se alguém perder a conexão?</dt>
          <dd>
            Deixe o aparelho que criou a sala com o jogo aberto e a tela
            acordada. No mesmo navegador, toque em{" "}
            <strong>Sua história continua</strong> ou digite o código da sala e
            toque em <strong>Retomar partida</strong>. O convite também funciona.
            Preserve os dados do navegador. Se o organizador sair, a
            turma aguarda sua volta. Quem criou a sala também pode, pelo menu,
            fazer uma escolha aleatória para um jogador desconectado ou pular a
            rodada sem dar pontos.
          </dd>
        </dl>
      </section>
      <div className="manual-footer">
        <button
          className="text-button"
          onClick={() =>
            root.current?.scrollIntoView({
              block: "start",
              behavior: "instant",
            })
          }
        >
          Voltar ao começo
        </button>
        {onClose && (
          <button className="button primary" onClick={onClose}>
            Entendi, vamos jogar
          </button>
        )}
      </div>
    </div>
  );
}
