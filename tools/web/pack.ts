// Godot 4.8 writes a v4 PCK with a directory at the end. Use file boundaries
// so a longer script or reordered large resource doesn't shift every block.
export type Block = { offset: number; bytes: number; digest: string };

export function directoryOffset(header: DataView) {
  if (
    header.getUint32(0) !== 0x47445043 ||
    header.getUint32(4, true) !== 4 ||
    header.getUint32(20, true) !== 2
  ) {
    throw new Error(
      "Expected an unencrypted Godot v4 pack with relative offsets",
    );
  }
  return Number(header.getBigUint64(32, true));
}

export function boundaries(header: DataView, directory: DataView) {
  const base = Number(header.getBigUint64(24, true));
  const end = directoryOffset(header);
  const starts = new Set([base, end]);
  const count = directory.getUint32(0, true);
  let cursor = 4;
  for (let i = 0; i < count; i++) {
    const nameSize = directory.getUint32(cursor, true);
    cursor += 4 + nameSize;
    const start = base + Number(directory.getBigUint64(cursor, true));
    if (start > end) throw new Error("Invalid pack offset");
    starts.add(start);
    // Offset, size, checksum and flags.
    cursor += 8 + 8 + 16 + 4;
  }

  const sorted = [...starts].sort((a, b) => a - b);
  const cuts = [0, base];
  for (let i = 1; i < sorted.length; i++) {
    const start = sorted[i - 1];
    const last = cuts.at(-1)!;
    if (start > last && sorted[i] - last > 128 * 1024) cuts.push(start);
  }
  cuts.push(end, end + directory.byteLength);
  return cuts;
}

export function blockPath(digest: string) {
  const id = digest
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return "blocks/" + id + ".pck";
}
