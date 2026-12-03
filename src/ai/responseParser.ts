import { CoachTurnResponseSchema, type CoachTurnResponse } from '../schemas/validators'

const BENGALI_CHAR_DETECT = /[\u0980-\u09FF]/
const BENGALI_CHAR_STRIP = /[\u0980-\u09FF\u0964\u0965]+/g
const INLINE_BENGALI_MARKER =
  /\b(?:in\s+(?:bengali|bangla)\b|(?:bengali|bangla)\s*(?:translation|meaning|hint)\s*:)/i
const TRAILING_BENGALI_INTRO =
  /(?:\s*(?:in\s+(?:bengali|bangla)|(?:bengali|bangla)\s*(?:translation|meaning|hint))\s*[,:]\s*)$/i
const HAS_LETTER_CHAR = /[A-Za-z\u0980-\u09FF]/

function stripNulls(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripNulls).filter((item) => item !== null && item !== undefined)
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== null && v !== undefined) {
        out[k] = stripNulls(v)
      }
    }
    return out
  }
  return value
}

export function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim()
  }
  return trimmed
}

/**
 * Bounded O(n) ReDoS-safe detector for LLM repetition loops such as
 * "ম্যা ম্যা ম্যা ম্যা" or "ম্যাগম্যা ম্যাগম্যা ম্যাগম্যা".
 */
export function hasRepetitionLoop(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.length < 8) return false

  // 1. Consecutive identical whitespace tokens (3+ repeats)
  const tokens = trimmed.slice(0, 1200).split(/\s+/)
  let sameTokenRun = 1
  for (let i = 1; i < tokens.length; i++) {
    const curr = tokens[i] ?? ''
    if (curr === tokens[i - 1] && curr.length >= 2 && HAS_LETTER_CHAR.test(curr)) {
      sameTokenRun += 1
      if (sameTokenRun >= 3) return true
    } else {
      sameTokenRun = 1
    }
  }

  // 2. Repeated character n-grams (length 2..12) after removing spaces (4+ consecutive repeats)
  const compact = trimmed.replace(/\s+/g, '').slice(0, 600)
  if (compact.length < 12) return false

  const maxUnit = Math.min(12, Math.floor(compact.length / 4))
  for (let unitLen = 2; unitLen <= maxUnit; unitLen++) {
    for (let i = 0; i <= compact.length - unitLen * 4; i++) {
      const unit = compact.slice(i, i + unitLen)
      if (!HAS_LETTER_CHAR.test(unit)) continue
      if (
        compact.slice(i + unitLen, i + unitLen * 2) === unit &&
        compact.slice(i + unitLen * 2, i + unitLen * 3) === unit &&
        compact.slice(i + unitLen * 3, i + unitLen * 4) === unit
      ) {
        return true
      }
    }
  }

  return false
}

/**
 * Ensures spoken English fields stay 100% pure English:
 * strips leaked "In Bengali..." tails, Bengali script, and loop fragments.
 */
export function sanitizeEnglishReply(raw: string): string {
  let text = raw.trim()
  if (!text) return ''

  // Only cut at "In Bengali..." when Bengali script actually appears after it
  const firstBengaliIdx = text.search(BENGALI_CHAR_DETECT)
  if (firstBengaliIdx !== -1) {
    const markerMatch = INLINE_BENGALI_MARKER.exec(text)
    if (markerMatch && markerMatch.index < firstBengaliIdx) {
      text = text.slice(0, markerMatch.index).trim()
    }
  }

  // Strip any remaining Bengali script and dangling "In Bengali:" suffix
  text = text
    .replace(BENGALI_CHAR_STRIP, ' ')
    .replace(TRAILING_BENGALI_INTRO, '')
    .replace(/\(\s*\)/g, ' ')
    .replace(/["'“”‘’]\s*["'“”‘’]/g, ' ')
    .replace(/\s+["'“”‘’]+$/g, '')
    .replace(/\s+([,.;!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s:,\-]+$/g, '')
    .trim()

  if (hasRepetitionLoop(text)) {
    const sentences = text.match(/[^.!?]+[.!?]*/g) ?? [text]
    const cleanSentences = sentences.map((s) => s.trim()).filter((s) => s && !hasRepetitionLoop(s))
    text = cleanSentences.join(' ').trim()
  }

  return text
}

/**
 * Drops corrupted Bengali loop gibberish instead of showing broken text to learners.
 */
export function sanitizeBengaliField(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (hasRepetitionLoop(trimmed)) return undefined
  return trimmed
}

function sanitizeCoachResponse(data: CoachTurnResponse): CoachTurnResponse | null {
  const cleanReply = sanitizeEnglishReply(data.reply)
  if (!cleanReply) return null

  const cleanCorrection = data.correction
    ? {
        learnerSaid: data.correction.learnerSaid.trim(),
        betterWay:
          sanitizeEnglishReply(data.correction.betterWay) || data.correction.betterWay.trim(),
        shortNoteBn: sanitizeBengaliField(data.correction.shortNoteBn) ?? '',
      }
    : undefined

  const cleanWordMeanings = data.wordMeanings
    .map((item) => ({
      word: item.word.trim(),
      meaningBn: sanitizeBengaliField(item.meaningBn) ?? '',
    }))
    .filter((item) => item.word.length > 0 && item.meaningBn.length > 0)

  const cleanStuckChips = data.stuckChips
    .map((chip) => ({
      level: chip.level,
      english: sanitizeEnglishReply(chip.english),
      bangla: sanitizeBengaliField(chip.bangla) ?? '',
    }))
    .filter((chip) => chip.english.length > 0)

  const cleanSayItBetter = data.sayItBetter ? sanitizeEnglishReply(data.sayItBetter) : undefined
  const cleanRepeatTarget = data.repeatTarget ? sanitizeEnglishReply(data.repeatTarget) : undefined

  const cleanAudioXRay = data.audioXRay
    ? {
        ...data.audioXRay,
        bengaliPhoneticTip: sanitizeBengaliField(data.audioXRay.bengaliPhoneticTip),
      }
    : undefined

  return {
    ...data,
    reply: cleanReply,
    correction: cleanCorrection,
    sayItBetter: cleanSayItBetter || undefined,
    bengaliHint: sanitizeBengaliField(data.bengaliHint),
    pronunciationNote: sanitizeBengaliField(data.pronunciationNote),
    repeatTarget: cleanRepeatTarget || undefined,
    wordMeanings: cleanWordMeanings,
    stuckChips: cleanStuckChips,
    audioXRay: cleanAudioXRay,
  }
}

function tryParseJsonFromText(raw: string): unknown | null {
  const cleaned = stripMarkdownFences(raw)
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        return null
      }
    }
    return null
  }
}

/**
 * Safely extracts the "reply" string from truncated JSON even if the closing quote was cut off.
 */
function tryExtractTruncatedReply(raw: string): string | null {
  const keyMatch = /"reply"\s*:\s*"/.exec(raw)
  if (!keyMatch) return null

  const start = keyMatch.index + keyMatch[0].length
  const maxEnd = Math.min(raw.length, start + 2000)
  let out = ''

  for (let i = start; i < maxEnd; i++) {
    const ch = raw[i]
    if (ch === '\\' && i + 1 < maxEnd) {
      const next = raw[i + 1]
      if (next === 'n') out += '\n'
      else if (next === 'r') out += '\r'
      else if (next === 't') out += '\t'
      else if (next === '"' || next === '\\' || next === '/') out += next
      else if (next === 'u' && i + 5 < maxEnd) {
        const hex = raw.slice(i + 2, i + 6)
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16))
          i += 4
        }
      }
      i += 1
      continue
    }
    if (ch === '"') break
    out += ch
  }

  const cleaned = sanitizeEnglishReply(out)
  return cleaned || null
}

function buildMinimalCoachResponse(
  reply: string,
  learnerTranscript = '',
  bengaliHint?: string,
  bengaliBridgeUsed = false,
): CoachTurnResponse | null {
  const cleanReply = sanitizeEnglishReply(reply)
  if (!cleanReply) return null

  return {
    learnerTranscript,
    reply: cleanReply,
    correction: undefined,
    sayItBetter: undefined,
    bengaliHint: sanitizeBengaliField(bengaliHint),
    pronunciationNote: undefined,
    repeatTarget: undefined,
    audioXRay: undefined,
    bengaliBridgeUsed,
    wordMeanings: [],
    stuckChips: [],
    completedObjectiveIds: [],
    evidenceProposal: {
      skill: 'speaking',
      outcome: 'developing',
      confidence: 'medium',
    },
  }
}

export function parseCoachModelOutput(
  rawText: string,
  fallbackUserText: string,
): CoachTurnResponse | null {
  const parsedUnknown = tryParseJsonFromText(rawText)

  if (parsedUnknown !== null) {
    const cleaned = stripNulls(parsedUnknown)
    const validated = CoachTurnResponseSchema.safeParse(cleaned)
    if (validated.success) {
      const normalized =
        !validated.data.learnerTranscript && fallbackUserText
          ? { ...validated.data, learnerTranscript: fallbackUserText }
          : validated.data
      return sanitizeCoachResponse(normalized)
    }

    if (cleaned && typeof cleaned === 'object') {
      const obj = cleaned as Record<string, unknown>
      if (typeof obj.reply === 'string' && obj.reply.trim().length > 0) {
        const transcript =
          typeof obj.learnerTranscript === 'string' && obj.learnerTranscript.trim().length > 0
            ? obj.learnerTranscript.trim()
            : fallbackUserText
        return buildMinimalCoachResponse(
          obj.reply.trim(),
          transcript,
          typeof obj.bengaliHint === 'string' ? obj.bengaliHint : undefined,
          Boolean(obj.bengaliBridgeUsed),
        )
      }
    }
  }

  // Truncated JSON recovery (e.g., if a model hit max_tokens mid-stream)
  const stripped = stripMarkdownFences(rawText).trim()
  if (stripped.startsWith('{')) {
    const recoveredReply = tryExtractTruncatedReply(stripped)
    if (recoveredReply) {
      return buildMinimalCoachResponse(recoveredReply, fallbackUserText)
    }
    return null
  }

  // Plain-text safety net: keep ONLY sanitized English text
  if (stripped.length > 0) {
    return buildMinimalCoachResponse(stripped, fallbackUserText)
  }

  return null
}
