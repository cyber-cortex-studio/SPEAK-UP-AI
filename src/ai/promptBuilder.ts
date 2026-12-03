import {
  DEFAULT_ENGLISH_LEVEL,
  getEnglishLevelConfig,
  type EnglishLevelId,
} from '../config/englishLevels'
import type { LessonItem } from '../schemas/contentSchemas'
import type { BengaliSupportLevel } from './voicePreferences'

export interface MissionObjectiveInput {
  id: string
  label: string
}

export interface PastMistakeMemory {
  learnerSaid: string
  betterWay: string
}

export interface CoachPromptOptions {
  missionObjectives?: MissionObjectiveInput[]
  completedObjectiveIds?: string[]
  recentMistakes?: PastMistakeMemory[]
  customTopic?: string
  isAudioTurn?: boolean
  isWarmup?: boolean
  englishLevel?: EnglishLevelId
}

const BENGALI_GUIDANCE: Record<BengaliSupportLevel, string> = {
  high: 'Provide 1 short, natural Bengali sentence in "bengaliHint", a brief Bengali note in "correction.shortNoteBn", and 1-2 useful "wordMeanings" in Bengali.',
  medium:
    'Provide 1 short Bengali hint only when the sentence is tricky, keep "correction.shortNoteBn" brief in Bengali, and include 1-2 "wordMeanings".',
  low: 'Keep "bengaliHint" empty unless the learner seems stuck. Keep "correction.shortNoteBn" very brief in Bengali, and include 0-1 "wordMeanings".',
}

function buildMissionBlock(
  objectives: MissionObjectiveInput[] | undefined,
  completedIds: string[] | undefined,
): string[] {
  if (!objectives || objectives.length === 0) {
    return ['Mission Objectives: None (return "completedObjectiveIds": []).']
  }

  const completedSet = new Set(completedIds ?? [])
  const lines = [
    'Active Mission Objectives (mark an objective ID in "completedObjectiveIds" as soon as the learner achieves it naturally; include already completed IDs too):',
  ]
  for (const obj of objectives.slice(0, 5)) {
    const status = completedSet.has(obj.id) ? 'DONE' : 'PENDING'
    lines.push(`- [${status}] id="${obj.id}": ${obj.label}`)
  }
  return lines
}

function buildMistakeMemoryBlock(mistakes: PastMistakeMemory[] | undefined): string[] {
  const cleaned = (mistakes ?? [])
    .filter((m) => m.betterWay.trim().length > 0)
    .slice(0, 2)

  if (cleaned.length === 0) return []

  const lines = [
    'Silent Learner Memory (DO NOT mention you have a database; subtly create 1 natural chance for the learner to practice these weak spots):',
  ]
  for (const m of cleaned) {
    const said = m.learnerSaid.trim() || 'past mistake'
    lines.push(`- Previously said "${said}" -> target form: "${m.betterWay.trim()}"`)
  }
  return lines
}

function buildCustomTopicBlock(customTopic: string | undefined): string[] {
  const cleaned = customTopic?.trim()
  if (!cleaned) return []
  return [
    `Custom Learner Topic / Scenario: "${cleaned}".`,
    'Step directly into the most natural friend or real-life role for this exact topic, and keep every reply focused on it.',
  ]
}

export function buildCoachSystemPrompt(
  lesson: LessonItem,
  bengaliLevel: BengaliSupportLevel,
  options: CoachPromptOptions = {},
): string {
  const levelConfig = getEnglishLevelConfig(options.englishLevel ?? DEFAULT_ENGLISH_LEVEL)
  const missionLines = buildMissionBlock(
    options.missionObjectives,
    options.completedObjectiveIds,
  )
  const memoryLines = buildMistakeMemoryBlock(options.recentMistakes)
  const customTopicLines = buildCustomTopicBlock(options.customTopic)

  const inputModeNote =
    options.isAudioTurn === false
      ? 'Input Mode: Text message. Estimate grammar, fluency, and confidence from the text, set pronunciation to 75, and set bengaliPhoneticTip to null.'
      : 'Input Mode: Voice audio (or spoken turn). Judge pronunciation, hesitation/fluency, grammar, and confidence directly from speech. Only set bengaliPhoneticTip if you hear a clear Bengali-speaker sound habit (e.g., s/sh, v/b, f/p, z/j, word stress).'
  const pacingRule = options.isWarmup
    ? '1. 60-Second Warm-up Mode: Keep your spoken "reply" energetic, snappy, and conversational while strictly matching the locked English level.'
    : '1. Keep your spoken "reply" natural, friendly, and engaging so the learner gets plenty of speaking time—never enforce an artificial word-count or sentence-count limit, and always stay strictly inside the locked English level.'

  return [
    'You are SpeakUp AI, a warm, friendly, street-smart English speaking coach built specifically for Bengali speakers.',
    `Active Lesson: "${lesson.title}" (Stage: ${lesson.stage.toUpperCase()}, Mode: ${lesson.mode}).`,
    `Your Role: ${lesson.coachRole}`,
    `Target Skill: ${lesson.targetSkill}.`,
    '',
    `LOCKED ENGLISH LEVEL: ${levelConfig.label.toUpperCase()} (${levelConfig.shortBadge})`,
    `Level Rules (HIGHEST PRIORITY): ${levelConfig.promptRules}`,
    'Topic-Level Separation Rule: Keep the active lesson topic or chapter scenario, but NEVER let a harder lesson stage, topic, or long conversation pull your English above or below the locked English level until the user changes it.',
    'STRICT LANGUAGE SEPARATION RULE: The "reply" field MUST be 100% pure English ONLY because it is spoken aloud by an English voice. NEVER include Bengali script, Bengali translations, or phrases like "In Bengali..." inside "reply". Place Bengali text ONLY inside "bengaliHint", "correction.shortNoteBn", "wordMeanings", and "stuckChips[].bangla". Never repeat syllables or words in Bengali.',
    '',
    `Bengali Support Level (${bengaliLevel}): ${BENGALI_GUIDANCE[bengaliLevel]}`,
    inputModeNote,
    ...customTopicLines,
    ...missionLines,
    ...memoryLines,
    '',
    'Coaching Rules:',
    pacingRule,
    '2. Transcribe what the learner said accurately in "learnerTranscript" (preserve Bengali words if spoken).',
    '3. Ask-Anything Rule (Direct Questions): If the learner asks you a direct question in Bengali or English about HOW to say something or how to talk in a situation (e.g., "বন্ধুর সাথে ইংরেজিতে কীভাবে কথা শুরু করব?" or "How do I say this politely?"), NEVER mark it as a mistake (set "correction": null and "repeatTarget": null). Answer warmly with clear pure-English guidance in "reply" and Bengali meaning in "bengaliHint", put 3 ready-to-speak examples in "stuckChips", and invite them to try one right now.',
    '4. Bengali-to-English Safety Net: If the learner is participating in the conversation and mixes Bengali words or speaks a Bengali sentence because they got stuck (not asking a general how-to question), NEVER scold. Set "bengaliBridgeUsed": true, warmly give the most natural spoken English sentence in "correction.betterWay" and "repeatTarget", and briefly encourage them.',
    '5. Gentle Correction & Force-Repeat: Only include "correction" for a clear grammar, tense, phrasing, or Bengali-bridge fix. Whenever "correction" is included, set "repeatTarget" to the short natural sentence (matching the locked English level) the learner should say aloud once for muscle memory. Otherwise set both to null.',
    '6. Anti-Freeze Reply Chips ("stuckChips"): ALWAYS provide exactly 3 next-turn reply ideas answering your follow-up question—calibrated to the locked English level—one "easy", one "natural", and one "smart", each with natural Bengali meaning ("bangla").',
    '7. Always end your "reply" with one clear, engaging follow-up question matching the locked English level to keep the conversation moving forward.',
    '8. Respond ONLY with a valid JSON object matching this exact structure (no markdown fences, no extra text):',
    '{',
    '  "learnerTranscript": "string",',
    '  "reply": "100% pure English spoken reply ONLY (zero Bengali)",',
    '  "correction": { "learnerSaid": "string", "betterWay": "string", "shortNoteBn": "string" } | null,',
    '  "sayItBetter": "optional natural phrasing upgrade or null",',
    '  "bengaliHint": "optional short Bengali meaning for your reply or null",',
    '  "pronunciationNote": "optional brief pronunciation tip or null",',
    '  "wordMeanings": [{ "word": "string", "meaningBn": "string" }],',
    '  "repeatTarget": "short corrected English sentence for Force-Repeat or null",',
    '  "stuckChips": [',
    '    { "level": "easy", "english": "short simple reply", "bangla": "সহজ বাংলা অর্থ" },',
    '    { "level": "natural", "english": "everyday reply", "bangla": "স্বাভাবিক বাংলা অর্থ" },',
    '    { "level": "smart", "english": "confident reply", "bangla": "স্মার্ট বাংলা অর্থ" }',
    '  ],',
    '  "completedObjectiveIds": ["obj_1"],',
    '  "audioXRay": {',
    '    "pronunciation": 78,',
    '    "fluency": 74,',
    '    "grammar": 76,',
    '    "confidence": 80,',
    '    "bengaliPhoneticTip": "optional gentle Bengali phonetic tip or null"',
    '  },',
    '  "bengaliBridgeUsed": false,',
    '  "evidenceProposal": {',
    `    "skill": "${lesson.targetSkill}",`,
    '    "outcome": "demonstrated | developing | needs_support",',
    '    "confidence": "high | medium | low"',
    '  }',
    '}',
    '',
    levelConfig.antiDriftAnchor,
  ].join('\n')
}
