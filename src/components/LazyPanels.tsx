import { Component, lazy, Suspense, type ReactNode } from "react";
import { Modal } from "./Modal";

const AboutContent = lazy(() =>
  import("./About").then((mod) => ({ default: mod.About })),
);
const RulesContent = lazy(() =>
  import("./Rules").then((mod) => ({ default: mod.Rules })),
);

export class PanelLoadBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function About({ onClose }: { onClose: () => void }) {
  return (
    <PanelLoadBoundary
      fallback={
        <Modal title="Sobre o Dizisso" onClose={onClose}>
          <p role="alert">Não foi possível carregar este painel.</p>
        </Modal>
      }
    >
      <Suspense
        fallback={
          <Modal title="Sobre o Dizisso" onClose={onClose}>
            <p role="status">Carregando…</p>
          </Modal>
        }
      >
        <AboutContent onClose={onClose} />
      </Suspense>
    </PanelLoadBoundary>
  );
}

export function Rules({ onClose }: { onClose: () => void }) {
  return (
    <PanelLoadBoundary
      fallback={<p role="alert">Não foi possível carregar o manual.</p>}
    >
      <Suspense fallback={<p role="status">Carregando o manual…</p>}>
        <RulesContent onClose={onClose} />
      </Suspense>
    </PanelLoadBoundary>
  );
}
