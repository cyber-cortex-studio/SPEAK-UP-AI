export type EnglishLevelId =
  | 'beginner'
  | 'beginner_plus'
  | 'intermediate'
  | 'intermediate_plus'
  | 'advanced'
  | 'advanced_plus'
  | 'expert'

export interface EnglishLevelConfig {
  id: EnglishLevelId
  label: string
  shortBadge: string
  tagline: string
  samplePreview: string
  promptRules: string
  antiDriftAnchor: string
}

export const DEFAULT_ENGLISH_LEVEL: EnglishLevelId = 'beginner'
const STORAGE_KEY = 'speakup_english_level'
const LEVEL_CHANGE_EVENT = 'speakup:english-level-change'

export const ENGLISH_LEVELS: readonly EnglishLevelConfig[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    shortBadge: 'Ultra-Simple',
    tagline: 'Daily basic words & crystal-clear grammar for first-time speakers.',
    samplePreview:
      'You did great! Today we can talk about your morning. What time did you wake up?',
    promptRules: [
      'Use ONLY ultra-simple, common everyday English words (basic 500-800 daily words) with 100% correct grammar.',
      'Use clear, direct, simple sentence structures so a first-time learner never feels intimidated.',
      'STRICTLY FORBIDDEN: idioms, phrasal verbs, academic words, formal business jargon, or complex clauses.',
      'Do NOT artificially cut off helpful explanations with a word-count limit; instead, express every idea using only ultra-simple daily words.',
      'Apply this exact Beginner simplicity to "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and all "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: BEGINNER — Every single sentence must stay ultra-simple with basic daily words and simple grammar. Never drift to higher vocabulary even if the lesson topic is advanced or the chat gets long.]',
  },
  {
    id: 'beginner_plus',
    label: 'Beginner+',
    shortBadge: 'Easy Flow',
    tagline: 'Simple vocabulary with easy connectors like "because", "so", and "then".',
    samplePreview:
      'That sounds like a nice morning! Do you usually eat breakfast at home, or do you eat later?',
    promptRules: [
      'Use simple, everyday English words with 100% correct grammar and gentle connecting words (and, but, because, so, then).',
      'Keep sentences clear and easy to follow without using rare words, heavy idioms, or formal jargon.',
      'Do NOT restrict length artificially; explain as naturally as needed while keeping all vocabulary at an easy Beginner+ level.',
      'Match this Beginner+ level across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: BEGINNER+ — Keep vocabulary simple and everyday with easy connectors. Do not drift into advanced or academic English.]',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    shortBadge: 'Everyday',
    tagline: 'Natural daily conversation with common phrases and practical vocabulary.',
    samplePreview:
      'That is a solid routine. How do you usually manage your time when your mornings get really busy?',
    promptRules: [
      'Use natural, practical everyday conversational English (B1 level) with common phrasal verbs (like wake up, figure out, catch up).',
      'Keep the tone friendly and conversational. Avoid obscure academic words or overly dense formal phrasing.',
      'Allow natural, complete replies without artificial word limits while staying strictly at an Intermediate difficulty.',
      'Match this Intermediate level across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: INTERMEDIATE — Stay in natural everyday conversational English. Do not drift into overly academic or C2 vocabulary.]',
  },
  {
    id: 'intermediate_plus',
    label: 'Intermediate+',
    shortBadge: 'Confident',
    tagline: 'Smooth everyday flow with natural transitions and opinion-sharing.',
    samplePreview:
      'It sounds like you have a balanced start to the day. Which part of your morning helps you stay focused the most?',
    promptRules: [
      'Use smooth, confident conversational English (upper-intermediate B1+/B2- level) with natural transitions and clear reasoning expressions.',
      'Encourage explaining opinions and reasons using natural phrasing without becoming stiff or overly academic.',
      'Let replies breathe naturally with no forced word-count cap while keeping the language solidly at Intermediate+.',
      'Match this Intermediate+ level across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: INTERMEDIATE+ — Maintain smooth, confident conversational English with natural transitions. Stay locked to this tier.]',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    shortBadge: 'Fluent',
    tagline: 'Articulate, nuanced English for fluent and professional conversations.',
    samplePreview:
      'Having a consistent morning structure really sets the tone. How do you adapt when unexpected priorities come up?',
    promptRules: [
      'Use fluent, articulate English (B2/C1 level) with precise vocabulary, natural idioms, and well-structured phrasing.',
      'Offer sharp, natural conversational upgrades in "sayItBetter" and thoughtful follow-up questions.',
      'Keep replies natural in length with no artificial word restriction.',
      'Match this Advanced fluency across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: ADVANCED — Maintain fluent, articulate B2/C1 English consistently throughout the session.]',
  },
  {
    id: 'advanced_plus',
    label: 'Advanced+',
    shortBadge: 'Executive',
    tagline: 'High-level analytical, persuasive, and debate-ready English.',
    samplePreview:
      'A disciplined routine often anchors productivity, though strict rigidity can backfire. Where do you personally draw the line?',
    promptRules: [
      'Use high-level, persuasive, and analytical English (C1+ level) with sophisticated phrasing, nuance, and professional clarity.',
      'Challenge the learner with insightful, thought-provoking questions and polished phrasing refinements.',
      'Keep replies naturally paced with no artificial word-count cap.',
      'Match this Advanced+ precision across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: ADVANCED+ — Maintain high-level analytical C1+ English consistently without watering down phrasing.]',
  },
  {
    id: 'expert',
    label: 'Expert',
    shortBadge: 'International',
    tagline: 'Global C2 / native-grade mastery with refined tone and precision.',
    samplePreview:
      'Deliberate morning rituals tend to compound over time, yet adaptability remains essential. How do you recalibrate under pressure?',
    promptRules: [
      'Use international C2 / native-grade English with effortless precision, refined tone, subtle nuance, and idiomatic mastery.',
      'Engage at an executive, globally fluent standard suitable for international conferences, leadership, and high-stakes discourse.',
      'Keep replies natural in length with no artificial word limit, maintaining crisp clarity and depth.',
      'Match this Expert international standard across "reply", "correction.betterWay", "sayItBetter", "repeatTarget", and "stuckChips".',
    ].join(' '),
    antiDriftAnchor:
      '[LOCKED LEVEL: EXPERT (INTERNATIONAL C2) — Maintain polished, native-grade international English consistently in every turn.]',
  },
] as const

const LEVEL_MAP: Record<EnglishLevelId, EnglishLevelConfig> = {
  beginner: ENGLISH_LEVELS[0],
  beginner_plus: ENGLISH_LEVELS[1],
  intermediate: ENGLISH_LEVELS[2],
  intermediate_plus: ENGLISH_LEVELS[3],
  advanced: ENGLISH_LEVELS[4],
  advanced_plus: ENGLISH_LEVELS[5],
  expert: ENGLISH_LEVELS[6],
}

export function isEnglishLevelId(value: unknown): value is EnglishLevelId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(LEVEL_MAP, value)
  )
}

export function getEnglishLevelConfig(levelId: EnglishLevelId): EnglishLevelConfig {
  return isEnglishLevelId(levelId) ? LEVEL_MAP[levelId] : LEVEL_MAP[DEFAULT_ENGLISH_LEVEL]
}

export function getSavedEnglishLevel(): EnglishLevelId {
  if (typeof window === 'undefined') return DEFAULT_ENGLISH_LEVEL
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isEnglishLevelId(raw) ? raw : DEFAULT_ENGLISH_LEVEL
  } catch {
    return DEFAULT_ENGLISH_LEVEL
  }
}

export function saveEnglishLevel(levelId: EnglishLevelId): EnglishLevelId {
  const safeLevel = isEnglishLevelId(levelId) ? levelId : DEFAULT_ENGLISH_LEVEL
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, safeLevel)
      window.dispatchEvent(new Event(LEVEL_CHANGE_EVENT))
    } catch {
      // Ignore storage errors in restricted webviews
    }
  }
  return safeLevel
}

export function subscribeEnglishLevel(listener: (level: EnglishLevelId) => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const handleChange = () => {
    listener(getSavedEnglishLevel())
  }

  window.addEventListener(LEVEL_CHANGE_EVENT, handleChange)
  window.addEventListener('storage', handleChange)
  return () => {
    window.removeEventListener(LEVEL_CHANGE_EVENT, handleChange)
    window.removeEventListener('storage', handleChange)
  }
}
