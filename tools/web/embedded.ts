/** Local HTML edition. Stream each packed resource from its own script
 * element. Drop the base64 data as soon as the engine owns its bytes. */
function winterBundledFile(name: string): Promise<Response> {
  const source = document.getElementById(name);
  if (!source) {
    throw new Error("Missing file " + name);
  }
  const type = source.getAttribute("data-mime")!;
  const length = source.getAttribute("data-size")!;
  const encoded = source.textContent ?? "";
  source.remove();
  let at = 0;
  const compressed = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (at >= encoded.length) {
        controller.close();
        return;
      }
      const next = Math.min(encoded.length, at + 131072);
      const raw = atob(encoded.slice(at, next));
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) {
        bytes[i] = raw.charCodeAt(i);
      }
      controller.enqueue(bytes);
      at = next;
    },
  });
  const stream = compressed.pipeThrough(new DecompressionStream("gzip"));
  return Promise.resolve(
    new Response(stream, {
      headers: { "Content-Type": type, "Content-Length": length },
    }),
  );
}

Object.assign(window, { winterBundledFile });
