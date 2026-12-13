import type { AiSettings } from "../shared/ai";

interface Pending {
  resolve: (bytes: Uint8Array) => void;
  reject: (error: Error) => void;
}

const pending = new Map<number, Pending>();
let sequence = 0;

export function requestImage(payload: {
  bytes: Uint8Array;
  ratio: string;
  settings: AiSettings;
}): Promise<Uint8Array> {
  return enqueue("gen", payload, "таймаут дорисовки");
}

export function requestStill(payload: {
  prompt: string;
  ratio: string;
  settings: AiSettings;
  reference?: Uint8Array;
}): Promise<Uint8Array> {
  return enqueue("gen-still", payload, "таймаут кадра");
}

function enqueue(
  type: "gen" | "gen-still",
  payload: { bytes?: Uint8Array; prompt?: string; ratio: string; settings: AiSettings; reference?: Uint8Array },
  timeoutMessage: string,
): Promise<Uint8Array> {
  const id = sequence + 1;
  sequence = id;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (!pending.has(id)) return;
      pending.delete(id);
      reject(new Error(timeoutMessage));
    }, 250000);
    pending.set(id, {
      resolve: (bytes) => {
        clearTimeout(timer);
        resolve(bytes);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    figma.ui.postMessage({ type, id, ...payload });
  });
}

export function settleImage(id: number, error?: string, bytes?: unknown): void {
  const item = pending.get(id);
  if (!item) return;
  pending.delete(id);
  if (error) {
    item.reject(new Error(error));
    return;
  }
  const data = asBytes(bytes);
  if (!data) {
    item.reject(new Error("пустой ответ модели"));
    return;
  }
  item.resolve(data);
}

function asBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (Array.isArray(value) && value.every((item) => typeof item === "number")) return new Uint8Array(value);
  return null;
}
