import { describe, expect, it } from 'vitest'
import { sanitizeTextForEnglishSpeech } from './androidSpeech'
import {
  hasRepetitionLoop,
  parseCoachModelOutput,
  sanitizeEnglishReply,
} from './responseParser'

describe('responseParser & TTS Bengali leak / repetition loop guard', () => {
  it('strips leaked "In Bengali..." gibberish loop from plain-text replies', () => {
    const raw =
      'That sounds like a fun movie experience! Which scene did you find the most entertaining? In Bengali, "সঙ্গম্যা ম্যা ম্যা ম্যা ম্যা ম্যা ম্যা ম্যা ম্যা"'
    const parsed = parseCoachModelOutput(raw, 'I liked the movie')
    expect(parsed).not.toBeNull()
    expect(parsed?.reply).toBe(
      'That sounds like a fun movie experience! Which scene did you find the most entertaining?',
    )
    expect(parsed?.reply).not.toMatch(/[\u0980-\u09FF]/)
  })

  it('drops corrupted Bengali loop inside JSON bengaliHint while keeping clean Bengali intact', () => {
    const corruptedJson = JSON.stringify({
      learnerTranscript: 'The story is amazing.',
      reply: 'That is great to hear! Do you have a favorite scene?',
      bengaliHint: 'একটি প্রত্যাগম্যাগম্যা ম্যাগম্যা ম্যাগম্যা ম্যাগম্যা ম্যাগম্যা',
      wordMeanings: [{ word: 'scene', meaningBn: 'দৃশ্য' }],
      stuckChips: [
        { level: 'easy', english: 'Yes, I liked the ending.', bangla: 'হ্যাঁ, শেষটা ভালো লেগেছে।' },
        { level: 'natural', english: 'The comedy scene was great.', bangla: 'কমেডি দৃশ্যটা দারুণ ছিল।' },
        { level: 'smart', english: 'The climax really stood out.', bangla: 'ক্লাইম্যাক্সটা সত্যিই অসাধারণ ছিল।' },
      ],
      completedObjectiveIds: [],
      audioXRay: {
        pronunciation: 80,
        fluency: 78,
        grammar: 75,
        confidence: 82,
      },
      bengaliBridgeUsed: false,
      evidenceProposal: { skill: 'speaking', outcome: 'developing', confidence: 'medium' },
    })

    const parsed = parseCoachModelOutput(corruptedJson, 'The story is amazing.')
    expect(parsed).not.toBeNull()
    expect(parsed?.reply).toBe('That is great to hear! Do you have a favorite scene?')
    expect(parsed?.bengaliHint).toBeUndefined()
    expect(parsed?.wordMeanings).toEqual([{ word: 'scene', meaningBn: 'দৃশ্য' }])
    expect(parsed?.stuckChips).toHaveLength(3)
  })

  it('recovers clean English reply when JSON gets truncated mid-loop', () => {
    const truncated =
      '{"learnerTranscript":"Good movie","reply":"That sounds great! What happened next?","bengaliHint":"সঙ্গম্যা ম্যা ম্যা ম্যা ম্যা'
    const parsed = parseCoachModelOutput(truncated, 'Good movie')
    expect(parsed).not.toBeNull()
    expect(parsed?.reply).toBe('That sounds great! What happened next?')
    expect(parsed?.bengaliHint).toBeUndefined()
  })

  it('preserves normal English sentences mentioning Bengali without Bengali script', () => {
    const normal = 'I love Bengali food! What is your favorite dish?'
    expect(sanitizeEnglishReply(normal)).toBe(normal)
    expect(sanitizeTextForEnglishSpeech(normal)).toBe(normal)
    expect(hasRepetitionLoop('আজকের দিনটা খুব সুন্দর ছিল।')).toBe(false)
    expect(hasRepetitionLoop('ম্যা ম্যা ম্যা ম্যা')).toBe(true)
  })

  it('sanitizes leaked Bengali and markdown symbols before Android TTS playback', () => {
    const dirty = 'Great job! *Keep going!* In Bengali, "সঙ্গম্যা ম্যা ম্যা ম্যা"'
    expect(sanitizeTextForEnglishSpeech(dirty)).toBe('Great job! Keep going!')
  })
})
