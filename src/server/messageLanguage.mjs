// Recognise Chinese and language-neutral originals without translating free text.
// The editor includes names such as 2B, 9S and YoRHa in its Chinese sentences.
export function originalMessageLanguage(content) {
  if (typeof content !== 'string' || !content.trim()) return null
  const text = content.replace(/\b(?:2B|9S|A2|Pod|YoRHa|NieR(?::Automata)?)\b/gi, '')
  if (!/\p{L}/u.test(text)) return 'zxx'
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja'
  if (/\p{Script=Hangul}/u.test(text)) return 'ko'
  const han = text.match(/\p{Script=Han}/gu)?.length ?? 0
  const otherLetters = text.replace(/\p{Script=Han}/gu, '').match(/\p{L}/gu)?.length ?? 0
  return han > 0 && han >= otherLetters ? 'zh' : null
}
