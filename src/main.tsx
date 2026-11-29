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
import "./styles.css";

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (this.state.error)
      return (
        <main className="fallback-error">
          <h1>A história fez uma pausa.</h1>
          <p>Reabra o jogo para retomar suas cartas e seu lugar.</p>
          <button className="button primary" onClick={() => location.reload()}>
            Reabrir o jogo
          </button>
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
