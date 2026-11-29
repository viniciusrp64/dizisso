import { describe, expect, it } from "vitest";
import {
  migrateBrandStorage,
  WIRE_NAMESPACE,
  readBrandValue,
  writeBrandValue,
  removeBrandValue,
} from "../../src/network/compat";
function storage() {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (i: number) => Array.from(values.keys())[i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  } satisfies Storage;
}
describe("Compatibilidade do rebrand", () => {
  it("preserva protocolo e copia sessão/host/preferências sem tocar outros sites", () => {
    const s = storage();
    s.setItem(`${WIRE_NAMESPACE}.session.v1`, "session");
    s.setItem(`${WIRE_NAMESPACE}.host.v1.ROOM`, "snapshot");
    s.setItem(`${WIRE_NAMESPACE}.sound`, "true");
    s.setItem("outro.projeto", "intacto");
    migrateBrandStorage(s);
    expect(s.getItem("dizisso.session.v1")).toBe("session");
    expect(s.getItem("dizisso.host.v1.ROOM")).toBe("snapshot");
    expect(s.getItem("dizisso.sound")).toBe("true");
    expect(s.getItem("outro.projeto")).toBe("intacto");
    expect(s.getItem(`${WIRE_NAMESPACE}.session.v1`)).toBe("session");
  });
  it("não sobrescreve sessão nova nem ressuscita sessão antiga após sair", () => {
    const s = storage();
    s.setItem(`${WIRE_NAMESPACE}.session.v1`, "antiga");
    s.setItem("dizisso.session.v1", "nova");
    migrateBrandStorage(s);
    expect(s.getItem("dizisso.session.v1")).toBe("nova");
    s.removeItem("dizisso.session.v1");
    migrateBrandStorage(s);
    expect(s.getItem("dizisso.session.v1")).toBeNull();
  });
  it("não impede a abertura se armazenamento estiver bloqueado", () => {
    const s = storage();
    s.getItem = () => {
      throw Error("bloqueado");
    };
    expect(() => migrateBrandStorage(s)).not.toThrow();
  });
});

describe("Retomada sob quota", () => {
  it("lê e atualiza slots antigos quando uma nova cópia não cabe", () => {
    const s = storage();
    s.setItem(`${WIRE_NAMESPACE}.session.v1`, "sessão");
    s.setItem(`${WIRE_NAMESPACE}.host.v1.ROOM`, "snapshot");
    const set = s.setItem;
    s.setItem = (key, value) => {
      if (s.getItem(key) === null)
        throw new DOMException("cheio", "QuotaExceededError");
      set(key, value);
    };
    migrateBrandStorage(s);
    expect(readBrandValue("session.v1", s)).toBe("sessão");
    expect(readBrandValue("host.v1.ROOM", s)).toBe("snapshot");
    writeBrandValue("host.v1.ROOM", "snapshot atualizado", s);
    expect(readBrandValue("host.v1.ROOM", s)).toBe("snapshot atualizado");
    removeBrandValue("session.v1", s);
    migrateBrandStorage(s);
    expect(readBrandValue("session.v1", s)).toBeNull();
  });
  it("não ressuscita a sessão quando só o marcador não cabe", () => {
    const s = storage();
    s.setItem(`${WIRE_NAMESPACE}.session.v1`, "antiga");
    const set = s.setItem;
    s.setItem = (key, value) => {
      if (key === "dizisso.migrated.v1")
        throw new DOMException("cheio", "QuotaExceededError");
      set(key, value);
    };
    migrateBrandStorage(s);
    expect(readBrandValue("session.v1", s)).toBe("antiga");
    removeBrandValue("session.v1", s);
    migrateBrandStorage(s);
    expect(readBrandValue("session.v1", s)).toBeNull();
  });
});
