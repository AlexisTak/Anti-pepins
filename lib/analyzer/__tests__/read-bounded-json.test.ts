import { readBoundedJson } from "../read-bounded-json";

it("compte les octets réels même sans Content-Length ou avec une valeur trompeuse", async () => {
  const bytes = new TextEncoder().encode('{"x":"réponse"}');
  const chunks = [bytes.slice(0, 7), bytes.slice(7)];
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk));
      controller.close();
    },
  });
  const headers = new Headers({ "content-length": "1" });
  await expect(readBoundedJson({ headers, body }, bytes.length - 1)).resolves.toEqual({ ok: false, status: 413 });
});

it("reconstruit l’UTF-8 sur les coupures de flux au seuil exact", async () => {
  const bytes = new TextEncoder().encode('{"x":"réponse"}');
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of bytes) controller.enqueue(new Uint8Array([byte]));
      controller.close();
    },
  });
  await expect(readBoundedJson({ headers: new Headers(), body }, bytes.length)).resolves.toEqual({
    ok: true, value: { x: "réponse" },
  });
});

it("refuse avant lecture un corps annoncé trop gros", async () => {
  const withReader = { getReader: jest.fn() } as unknown as ReadableStream<Uint8Array>;
  const headers = new Headers({ "content-length": "1024" });
  await expect(readBoundedJson({ headers, body: withReader }, 16)).resolves.toEqual({ ok: false, status: 413 });
  expect(withReader.getReader).not.toHaveBeenCalled();
});
