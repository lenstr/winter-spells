export const gifts = [
  ["heart", "Медовое сердечко", "Пекарня"],
  ["letter", "Марка с совой", "Почтовый архив"],
  ["snow", "Вечная снежинка", "Снежная мастерская"],
  ["star8", "Осколок рассвета", "Зал солнечных зеркал"],
] as const;

export function readSouvenirs(ids: unknown) {
  if (Array.isArray(ids)) {
    return gifts.flatMap((_, i) => (ids.includes(i) ? [i] : []));
  }
}
