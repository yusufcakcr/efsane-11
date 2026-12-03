/** Nicknames on the shared table: short, plain characters, and a basic swear filter (Turkish and English). */

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 16;

const ALLOWED = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u;

/** Look-alike digits and Turkish letters folded, so "S1KT1R" and "sıktır" read the same. */
const FOLD: Record<string, string> = {
  '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's',
  ı: 'i', ş: 's', ç: 'c', ğ: 'g', ü: 'u', ö: 'o', â: 'a', î: 'i', û: 'u',
};

const fold = (value: string) =>
  [...value.toLocaleLowerCase('tr')]
    .map((char) => FOLD[char] ?? char)
    .join('')
    .replace(/[^a-z]+/g, ' ')
    // "siiiik" and "sik" are the same word.
    .replace(/([a-z])\1+/g, '$1')
    .trim();

/** Rare enough to block anywhere inside a name. */
const BLOCKED_ANYWHERE = [
  'orospu', 'oruspu', 'orspu', 'aminako', 'aminagoy', 'amcik', 'siktir', 'sikerim', 'sikeyim', 'sikik', 'sikis', 'pezevenk',
  'yavsak', 'kahpe', 'gavat', 'surtuk', 'kaltak', 'ananisik', 'anani', 'bacini', 'fuck', 'bitch', 'porno',
];
/** Short words that also sit inside harmless words, so only blocked as whole words. */
const BLOCKED_WORDS = new Set(['amk', 'aq', 'mk', 'oc', 'pic', 'got', 'sik', 'sikim', 'yarak', 'ibne', 'pust', 'sex', 'niger', 'niga']);

export const isOffensive = (name: string) => {
  const folded = fold(name);
  const joined = folded.replace(/ /g, '');
  return BLOCKED_ANYWHERE.some((root) => joined.includes(root)) || folded.split(' ').some((word) => BLOCKED_WORDS.has(word));
};

export type NicknameCheck = { ok: true; name: string } | { ok: false; reason: string };

export const checkNickname = (value: unknown): NicknameCheck => {
  const name = typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
  if ([...name].length < NICKNAME_MIN || [...name].length > NICKNAME_MAX) {
    return { ok: false, reason: `Takma ad ${NICKNAME_MIN}-${NICKNAME_MAX} karakter olmalı.` };
  }
  if (!ALLOWED.test(name)) return { ok: false, reason: 'Takma adda yalnız harf, rakam, boşluk, nokta, tire ve alt çizgi olabilir.' };
  if (isOffensive(name)) return { ok: false, reason: 'Bu takma ad kullanılamaz.' };
  return { ok: true, name };
};
