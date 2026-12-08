import type { DomainPack } from './types';

export const languagesPack: DomainPack = {
  key: "languages",
  name: "Languages",
  description: "Vocabulary, grammar, listening and speaking, toward real conversations.",
  creationKinds: ["conversation", "journal entry", "recording", "translation", "flashcard set"],
  sessionFields: [{ key: "minutes_speaking", label: "Minutes speaking", type: 'number' }],
  promptHints:
    "Domain: language learning. Prefer short daily output (speaking or writing a few sentences) over passive review. Suggest using words the learner already knows in new sentences. Do not assume which language unless the learner named one.",
  tools: ['timer'],
  reflectionPrompts: [
    "Which words or phrases did you use today without translating in your head?",
    "What did you fail to say, and what is the missing word or pattern?",
    "What did you understand in real speech that you could not a month ago?",
    "What mistake do you keep repeating?",
  ],
  modules: [
    {
      key: "sounds",
      name: "Sounds and reading",
      description: "Hearing and reading the language accurately.",
      items: [
        ["Alphabet and pronunciation", 'concept', "The writing system and the sounds each letter or character makes."],
        ["Stress and intonation", 'concept', "Which parts of words and sentences are emphasised, and how pitch carries meaning.", ["Alphabet and pronunciation"]],
        ["Shadowing", 'technique', "Repeating along with a native speaker, copying rhythm and tone.", ["Stress and intonation"]],
        ["Reading simple texts", 'skill', "Understanding short texts written for learners.", ["Alphabet and pronunciation"]],
      ],
    },
    {
      key: "words",
      name: "Words and grammar",
      description: "The building blocks of sentences.",
      items: [
        ["Core vocabulary", 'concept', "The few hundred most common words that cover most everyday speech."],
        ["Spaced repetition", 'technique', "Reviewing words just before you would forget them.", ["Core vocabulary"]],
        ["Basic sentence structure", 'concept', "Word order for statements, questions and negatives.", ["Core vocabulary"]],
        ["Verb tenses", 'concept', "Talking about the present, past and future.", ["Basic sentence structure"]],
        ["Common phrases", 'skill', "Ready-made greetings, requests and polite expressions.", ["Core vocabulary"]],
      ],
    },
    {
      key: "using",
      name: "Using the language",
      description: "Understanding and speaking with real people.",
      items: [
        ["Listening practice", 'skill', "Following slow, then natural, spoken language.", ["Core vocabulary"]],
        ["Speaking from memory", 'skill', "Saying what you mean without reading it first.", ["Common phrases", "Basic sentence structure"]],
        ["Writing short entries", 'skill', "Keeping a simple journal that stretches what you know.", ["Verb tenses"]],
        ["Having a conversation", 'skill', "Keeping a real exchange going and recovering when you get stuck.", ["Speaking from memory", "Listening practice"]],
      ],
    },
  ],
};
