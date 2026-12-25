import { useId, useState } from "react";
import { asset, provisionalDeck } from "../cards";
import { normalizeCode } from "../network/crypto";
import { sessionForEntry, type Session } from "../network/storage";
import { Card } from "./Card";
import { Icon } from "./Icon";
import { Modal } from "./Modal";
import { About } from "./About";
import { Rules } from "./Rules";

const ENTRY_MODES = [
  { mode: "create", label: "Criar uma sala" },
  { mode: "join", label: "Entrar com código" },
] as const;

export function Home({
  initialCode,
  saved,
  busy,
  error,
  onCreate,
  onJoin,
  onResume,
  onErase,
}: {
  initialCode: string;
  saved: Session | null;
  busy: boolean;
  error: string;
  onCreate: (name: string, screen: boolean) => void;
  onJoin: (code: string, name: string, screen: boolean) => void;
  onResume: () => void;
  onErase: () => void;
}) {
  const [mode, setMode] = useState<"create" | "join">(
    initialCode ? "join" : "create",
  );
  const tabsId = useId();
  const tabId = (entry: string) => `${tabsId}-tab-${entry}`;
  const panelId = (entry: string) => `${tabsId}-panel-${entry}`;
  const [name, setName] = useState(saved?.name ?? "");
  const [code, setCode] = useState(initialCode);
  const [screen, setScreen] = useState(
    new URLSearchParams(location.search).get("screen") === "1",
  );
  const resume = mode === "join" ? sessionForEntry(saved, code, screen) : null;
  const [rules, setRules] = useState(false);
  const [about, setAbout] = useState(false);
  const [more, setMore] = useState(false);
  const [erasing, setErasing] = useState(false);
  return (
    <main className="home-shell">
      <header className="home-header">
        <a
          className="brand"
          href={location.pathname}
          aria-label="Dizisso, início"
        >
          <Icon name="moon" />
          <span>
            dizisso<span className="brand-star">✦</span>
          </span>
        </a>
        <button className="text-button" onClick={() => setRules(true)}>
          <Icon name="help" />
          Como jogar
        </button>
      </header>
      <section className="home-content">
        <div className="home-story">
          <span className="eyebrow">
            <i /> UM JOGO DE IMAGINAÇÃO, EM BOA COMPANHIA
          </span>
          <h1>
            Uma pista.
            <br />
            Muitas <em>histórias.</em>
          </h1>
          <p className="home-subtitle">
            O que essa imagem diz para você?
            <br />
            Descubra o que passa pela cabeça dos seus amigos.
          </p>
          <div
            className="home-art"
            role="group"
            aria-label="Cartas de exemplo do Dizisso"
          >
            <div className="art-halo" />
            <img
              className="home-board"
              src={asset("assets/board/tabuleiro-base.webp")}
              alt=""
            />
            <div className="home-card home-card-left">
              <Card cardId={27} />
            </div>
            <div className="home-card home-card-right">
              <Card cardId={76} />
            </div>
            <div className="home-card home-card-front">
              <Card cardId={14} />
            </div>
            <span className="art-star art-star-one">✦</span>
            <span className="art-star art-star-two">✧</span>
            <span className="art-ticket">
              <Icon name="sparkle" />
              “Nem tudo é o que parece.”
            </span>
          </div>
          <div className="home-facts">
            <span>
              <Icon name="users" />3 a 10 pessoas
            </span>
            <span>
              <Icon name="cards" />
              Cada um no seu celular
            </span>
            <span>
              <Icon name="board" />
              Com ou sem TV
            </span>
          </div>
        </div>
        <div className={saved ? "entry-panel has-session" : "entry-panel"}>
          {saved && (
            <button className="resume-card" onClick={onResume} disabled={busy}>
              <span className="resume-icon">
                <Icon name="board" />
              </span>
              <span>
                <b>Sua história continua</b>
                <small>
                  Retomar sala {saved.code.slice(0, 4)} {saved.code.slice(4)}
                </small>
              </span>
              <Icon name="chevronRight" />
            </button>
          )}
          <div className="entry-inner">
            <span className="tiny-label">JUNTE SEUS AMIGOS</span>
            <h2>Vamos jogar?</h2>
            <p>Sem conta, sem instalar. Só entrar e imaginar.</p>
            <div
              className="entry-tabs"
              role="tablist"
              aria-label="Entrar no jogo"
              onKeyDown={(event) => {
                let next: typeof mode;
                switch (event.key) {
                  case "ArrowLeft":
                  case "ArrowRight":
                    next = mode === "create" ? "join" : "create";
                    break;
                  case "Home":
                    next = "create";
                    break;
                  case "End":
                    next = "join";
                    break;
                  default:
                    return;
                }
                event.preventDefault();
                setMode(next);
                document.getElementById(tabId(next))?.focus();
              }}
            >
              {ENTRY_MODES.map((entry) => (
                <button
                  key={entry.mode}
                  type="button"
                  role="tab"
                  id={tabId(entry.mode)}
                  aria-controls={panelId(entry.mode)}
                  aria-selected={mode === entry.mode}
                  tabIndex={mode === entry.mode ? 0 : -1}
                  onClick={() => setMode(entry.mode)}
                >
                  {entry.label}
                </button>
              ))}
            </div>
            {ENTRY_MODES.map((entry) => (
              <div
                key={entry.mode}
                id={panelId(entry.mode)}
                role="tabpanel"
                aria-labelledby={tabId(entry.mode)}
                hidden={mode !== entry.mode}
              >
                {mode === entry.mode && (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (mode === "create") onCreate(name, screen);
                      else onJoin(normalizeCode(code), name, screen);
                    }}
                  >
                    {!screen && (
                      <label className="field">
                        Seu nome
                        <input
                          autoComplete="nickname"
                          name="name"
                          placeholder="Como podemos te chamar?"
                          value={resume?.name ?? name}
                          readOnly={!!resume}
                          onChange={(e) => setName(e.target.value)}
                          minLength={2}
                          maxLength={22}
                          required
                          disabled={busy}
                        />
                      </label>
                    )}
                    {mode === "join" && (
                      <label className="field">
                        Código da sala
                        <input
                          className="code-input"
                          value={code}
                          onChange={(e) =>
                            setCode(normalizeCode(e.target.value))
                          }
                          placeholder="ABCD 2345"
                          minLength={8}
                          maxLength={9}
                          autoComplete="off"
                          autoCapitalize="characters"
                          spellCheck="false"
                          required
                          disabled={busy}
                        />
                      </label>
                    )}
                    {screen && (
                      <div className="screen-note">
                        <Icon name="board" />
                        <span>
                          Este aparelho será uma tela central. Os jogadores
                          entram pelos próprios celulares.
                        </span>
                      </div>
                    )}
                    {error && (
                      <p className="form-error" role="alert">
                        {error}
                      </p>
                    )}
                    <button
                      className="button primary entry-submit"
                      type="submit"
                      disabled={busy}
                    >
                      {busy ? (
                        <>
                          <span className="spinner" />
                          Preparando sua história…
                        </>
                      ) : mode === "create" ? (
                        "Criar sala e convidar"
                      ) : resume ? (
                        screen ? (
                          "Retomar tela central"
                        ) : (
                          "Retomar partida"
                        )
                      ) : (
                        "Entrar na sala"
                      )}
                    </button>
                  </form>
                )}
              </div>
            ))}
            <p className="entry-caption">
              {mode === "create"
                ? "Você recebe um código para compartilhar com a turma."
                : resume && !screen
                  ? "Seu lugar está guardado. Você volta com suas cartas e pontos."
                  : "O código aparece no aparelho de quem criou a sala."}
            </p>
            <button
              className="subtle-options"
              onClick={() => setMore(!more)}
              aria-expanded={more}
            >
              <Icon name="more" />
              Outras formas de jogar
            </button>
            {more && (
              <label className="toggle-row">
                <span>
                  <b>Usar como tela central</b>
                  <small>
                    Um tabuleiro compartilhado, sem ocupar uma vaga.
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={screen}
                  onChange={(e) => setScreen(e.target.checked)}
                  role="switch"
                />
              </label>
            )}
          </div>
          <div className="entry-bottom">
            <span>✦</span> A melhor pista deixa uma dúvida no ar.
          </div>
        </div>
      </section>
      <footer className="home-footer">
        <a
          className="creator-credit"
          href="https://github.com/viniciusrp64"
          target="_blank"
          rel="noopener noreferrer"
        >
          Desenvolvido por <strong>Vinicius</strong>
        </a>
        <button
          className="text-button about-link"
          onClick={() => setAbout(true)}
        >
          Sobre e privacidade
        </button>
        <button
          className="text-button about-link"
          disabled={busy}
          onClick={() => setErasing(true)}
        >
          Apagar dados deste aparelho
        </button>
        {provisionalDeck && (
          <span>Baralho de ensaio · 120 cartas simbólicas</span>
        )}
      </footer>
      {about && <About onClose={() => setAbout(false)} />}
      {erasing && (
        <Modal
          title="Apagar dados deste aparelho?"
          onClose={() => setErasing(false)}
        >
          <p>
            Isso remove sessões, salas salvas, chaves e preferências do Dizisso
            neste navegador, incluindo cópias antigas. Uma sala organizada aqui
            não poderá ser retomada.
          </p>
          <p>
            Os aparelhos dos amigos e registros dos provedores não são apagados.
          </p>
          <button className="button primary" onClick={onErase}>
            Apagar agora
          </button>
          <button
            className="button secondary"
            onClick={() => setErasing(false)}
          >
            Cancelar
          </button>
        </Modal>
      )}
      {rules && (
        <Modal title="Como jogar Dizisso" onClose={() => setRules(false)}>
          <Rules onClose={() => setRules(false)} />
        </Modal>
      )}
    </main>
  );
}
