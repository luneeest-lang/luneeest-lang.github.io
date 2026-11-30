function splitLines(text) {
  return text.split(/\r\n|\r|\n/);
}

// bytesKr follows the common Korean convention (EUC-KR style): ASCII is 1 byte,
// every other character, including Hangul, is 2 bytes.
function byteCounts(text) {
  let bytesKr = 0;
  let bytesUtf8 = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    bytesKr += code < 0x80 ? 1 : 2;
    bytesUtf8 += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return { bytesKr, bytesUtf8 };
}

function charCount(text) {
  if (text === '') {
    return { chars: 0, charsNoSpaces: 0, words: 0, lines: 0, bytesKr: 0, bytesUtf8: 0 };
  }
  return {
    chars: text.length,
    charsNoSpaces: text.replace(/\s/g, '').length,
    words: text.split(/\s+/).filter(Boolean).length,
    lines: splitLines(text).length,
    ...byteCounts(text),
  };
}

function convertCase(text, mode) {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'title') {
    return text.toLowerCase().replace(/(^|\s)(\S)/g, (_, space, char) => space + char.toUpperCase());
  }
  if (mode === 'sentence') {
    const lower = text.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  throw new RangeError(`unknown mode: ${mode}`);
}

function cleanupLines(text, { joinLines = false } = {}) {
  const trimmed = splitLines(text).map((line) => line.trim());
  if (joinLines) {
    return trimmed.filter((line) => line !== '').join(' ');
  }
  const collapsed = [];
  for (const line of trimmed) {
    if (line === '' && collapsed[collapsed.length - 1] === '') continue;
    collapsed.push(line);
  }
  while (collapsed.length && collapsed[0] === '') collapsed.shift();
  while (collapsed.length && collapsed[collapsed.length - 1] === '') collapsed.pop();
  return collapsed.join('\n');
}

function dedupeLines(text, { ignoreCase = false } = {}) {
  const seen = new Set();
  const kept = [];
  let removed = 0;
  for (const line of splitLines(text)) {
    if (line === '') {
      kept.push(line);
      continue;
    }
    const key = ignoreCase ? line.toLowerCase() : line;
    if (seen.has(key)) {
      removed += 1;
      continue;
    }
    seen.add(key);
    kept.push(line);
  }
  return { result: kept.join('\n'), removed };
}

// Korean 2-set (dubeolsik) keyboard: text typed in the wrong input mode.
const KEY_TO_JAMO = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ',
};
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const MEDIALS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const DOUBLE_VOWELS = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const DOUBLE_FINALS = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };

function invert(map) {
  const out = {};
  for (const [key, value] of Object.entries(map)) out[value] = key;
  return out;
}
const JAMO_TO_KEY = invert(KEY_TO_JAMO);
const SPLIT_VOWEL = invert(DOUBLE_VOWELS);
const SPLIT_FINAL = invert(DOUBLE_FINALS);

function isVowel(jamo) {
  return MEDIALS.includes(jamo);
}

function keyJamo(char) {
  return KEY_TO_JAMO[char] || (/[A-Z]/.test(char) ? KEY_TO_JAMO[char.toLowerCase()] : undefined);
}

function englishToKorean(text) {
  let out = '';
  let cho = '';
  let jung = '';
  let jong = '';
  const flush = () => {
    if (cho && jung) {
      out += String.fromCharCode(0xac00 + (INITIALS.indexOf(cho) * 21 + MEDIALS.indexOf(jung)) * 28 + FINALS.indexOf(jong));
    } else {
      out += cho + jung;
    }
    cho = '';
    jung = '';
    jong = '';
  };
  for (const char of text) {
    const jamo = keyJamo(char);
    if (!jamo) {
      flush();
      out += char;
      continue;
    }
    if (isVowel(jamo)) {
      if (jong) {
        // The last consonant moves to start the next syllable: 갑 + ㅣ = 가비.
        const parts = SPLIT_FINAL[jong];
        const next = parts ? parts[1] : jong;
        jong = parts ? parts[0] : '';
        flush();
        cho = next;
        jung = jamo;
      } else if (jung && DOUBLE_VOWELS[jung + jamo]) {
        jung = DOUBLE_VOWELS[jung + jamo];
      } else if (cho && !jung) {
        jung = jamo;
      } else {
        flush();
        jung = jamo;
      }
    } else if (cho && jung) {
      if (!jong && FINALS.includes(jamo)) {
        jong = jamo;
      } else if (jong && DOUBLE_FINALS[jong + jamo]) {
        jong = DOUBLE_FINALS[jong + jamo];
      } else {
        flush();
        cho = jamo;
      }
    } else {
      flush();
      cho = jamo;
    }
  }
  flush();
  return out;
}

function jamoKeys(jamo) {
  if (!jamo) return '';
  const split = SPLIT_VOWEL[jamo] || SPLIT_FINAL[jamo];
  if (split) return [...split].map((part) => JAMO_TO_KEY[part]).join('');
  return JAMO_TO_KEY[jamo] || jamo;
}

function koreanToEnglish(text) {
  let out = '';
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const index = code - 0xac00;
      out += jamoKeys(INITIALS[Math.floor(index / 588)])
        + jamoKeys(MEDIALS[Math.floor((index % 588) / 28)])
        + jamoKeys(FINALS[index % 28]);
    } else if (code >= 0x3131 && code <= 0x3163) {
      out += jamoKeys(char);
    } else {
      out += char;
    }
  }
  return out;
}

function keyboardConvert(text, mode = 'auto') {
  const direction = mode === 'auto'
    ? (/[가-힣ㄱ-ㅣ]/.test(text) ? 'toEn' : 'toKo')
    : mode;
  if (direction !== 'toKo' && direction !== 'toEn') throw new RangeError(`unknown mode: ${mode}`);
  return { result: direction === 'toKo' ? englishToKorean(text) : koreanToEnglish(text), direction };
}

const api = { charCount, convertCase, cleanupLines, dedupeLines, keyboardConvert };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.ToolLogic = Object.assign(window.ToolLogic || {}, api);
