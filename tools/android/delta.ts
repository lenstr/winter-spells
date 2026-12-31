// Reuse unchanged byte ranges, including compressed ZIP entries and padding.
// Each record is a little-endian (source offset, length) pair. Offset
// 0xffffffff marks literal bytes that follow the pair in the patch.
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const [basePath, targetPath, patchPath] = process.argv.slice(2);
if (!patchPath) throw new Error("Usage: bun tools/android/delta.ts BASE.apk TARGET.apk OUTPUT.delta");
const base = readFileSync(basePath);
const target = readFileSync(targetPath);
const stride = 512;
const index = new Map<number, number>();
for (let i = 0; i + stride <= base.length; i += stride) {
  index.set(base.readUInt32LE(i), i);
}

const records: Buffer[] = [];
const check: Buffer[] = [];
function record(offset: number, bytes: Buffer) {
  if (!bytes.length) return;
  const header = Buffer.alloc(8);
  header.writeUInt32LE(offset);
  header.writeUInt32LE(bytes.length, 4);
  records.push(header);
  if (offset === 0xffffffff) records.push(bytes);
  check.push(bytes);
}

let start = 0;
for (let pos = 0; pos + stride <= target.length; ) {
  const match = index.get(target.readUInt32LE(pos));
  if (match === undefined || !base.subarray(match, match + stride).equals(target.subarray(pos, pos + stride))) {
    pos++;
    continue;
  }
  let from = match;
  while (pos > start && from > 0 && base[from - 1] === target[pos - 1]) {
    from--;
    pos--;
  }
  record(0xffffffff, target.subarray(start, pos));
  let end = match + stride;
  while (end < base.length && pos + end - from < target.length && base[end] === target[pos + end - from]) end++;
  record(from, base.subarray(from, end));
  pos += end - from;
  start = pos;
}
record(0xffffffff, target.subarray(start));
assert(Buffer.concat(check).equals(target));
const patch = Buffer.concat(records);
writeFileSync(patchPath, patch);
console.log(patchPath, patch.length, "bytes");
