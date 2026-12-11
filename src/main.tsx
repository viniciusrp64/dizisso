import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-400-italic.css";
import App from "./App";
import { migrateBrandStorage } from "./network/compat";
import { eraseLocalData } from "./network/retention";
import "./styles.css";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  {
    error: boolean;
    reference: string;
    confirming: boolean;
    eraseFailed: boolean;
  }
> {
  state = {
    error: false,
    reference: "DIZ-GERAL",
    confirming: false,
    eraseFailed: false,
  };

  static getDerivedStateFromError() {
    return { error: true };
  }

  componentDidCatch(error: unknown) {
    const reference =
      error instanceof TypeError
        ? "DIZ-TIPO"
        : error instanceof SyntaxError
          ? "DIZ-SINTAXE"
          : error instanceof RangeError
            ? "DIZ-FAIXA"
            : "DIZ-GERAL";
    this.setState({ reference });
  }

  eraseAndReload() {
    if (eraseLocalData()) location.reload();
    else this.setState({ eraseFailed: true });
  }

  render() {
    if (this.state.error)
      return (
        <main className="fallback-error">
          <h1>A história fez uma pausa.</h1>
          <p>Reabra o jogo para retomar suas cartas e seu lugar.</p>
          <p>Referência {this.state.reference}</p>
          <button className="button primary" onClick={() => location.reload()}>
            Reabrir o jogo
          </button>
          {this.state.confirming ? (
            <>
              <p>Os dados do Dizisso salvos neste aparelho serão apagados.</p>
              <div className="modal-actions">
                <button
                  className="button secondary"
                  onClick={() =>
                    this.setState({ confirming: false, eraseFailed: false })
                  }
                >
                  Cancelar
                </button>
                <button
                  className="button danger"
                  onClick={() => this.eraseAndReload()}
                >
                  Apagar agora
                </button>
              </div>
              {this.state.eraseFailed && (
                <p role="alert">
                  Não foi possível apagar os dados deste aparelho.
                </p>
              )}
            </>
          ) : (
            <button
              className="button secondary"
              onClick={() => this.setState({ confirming: true })}
            >
              Apagar dados deste aparelho
            </button>
          )}
        </main>
      );
    return this.props.children;
  }
}
migrateBrandStorage();
ReactDOM.createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
