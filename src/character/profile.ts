export const styles = ["Волны", "Короткая", "Кудри"];
export const locks = [
  ["Медь", 0x9d3e21, 0xce6532],
  ["Каштан", 0x502e20, 0x986037],
  ["Ворон", 0x21172c, 0x49394d],
  ["Мёд", 0xcf832e, 0xffc460],
  ["Иней", 0xb5b3ca, 0xfff1de],
  ["Сирень", 0x683c8d, 0xc481e5],
] as const;

export const robes = [
  ["Зимнее солнце", 0x18546c, 0x0e354e, 0xff8421, 0xbf4212],
  ["Дикая роза", 0x91325c, 0x501738, 0xffce56, 0xc57619],
  ["Малахит", 0x176153, 0x133846, 0xdc3046, 0x95162c],
  ["Млечный Путь", 0x49308e, 0x301b59, 0x4af1d5, 0x1eaaa7],
  ["Алый бархат", 0xa82a27, 0x690e28, 0xffdb8a, 0xc58447],
  ["Синий лёд", 0x323d88, 0x241d57, 0x59d3ff, 0x1261ad],
] as const;

export type Profile = {
  name: string;
  slot: 0 | 1;
  robe: number;
  style: number;
  colour: number;
};

export function playerName(value: string) {
  return Array.from(value.normalize("NFC").replace(/[^\p{L}\p{M} ’'-]/gu, ""))
    .slice(0, 50)
    .join("");
}

export function readProfile(input: unknown): Profile | undefined {
  if (!input || typeof input !== "object") {
    return;
  }
  const { name, slot, robe, style, colour } = input as Partial<Profile>;
  if (typeof name !== "string" || (slot !== 0 && slot !== 1)) {
    return;
  }
  const clean = playerName(name).trim();
  if (!/\p{L}/u.test(clean)) {
    return;
  }
  function index(value: unknown, length: number) {
    return typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < length
      ? value
      : 0;
  }
  return {
    name: clean,
    slot,
    robe: index(robe, robes.length),
    style: index(style, styles.length),
    colour: index(colour, locks.length),
  };
}
