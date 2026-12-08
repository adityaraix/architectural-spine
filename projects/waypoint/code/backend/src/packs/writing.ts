import type { DomainPack } from './types';

export const writingPack: DomainPack = {
  key: "writing",
  name: "Writing",
  description: "Clear sentences, strong structure and a voice that is yours.",
  creationKinds: ["essay", "story", "article", "journal entry", "draft"],
  sessionFields: [{ key: "words_written", label: "Words written", type: 'number' }],
  promptHints:
    "Domain: writing. Prefer short regular writing sessions with a clear small goal (a paragraph, a scene, an opening). Suggest rewriting something already written. Writers the learner names are things to study for technique, not to imitate.",
  tools: ['timer'],
  reflectionPrompts: [
    "What sentence from this week are you proudest of, and why?",
    "Where did you get stuck, and what unstuck you?",
    "What did you cut that made the piece better?",
    "Whose writing did you read, and what did they do that you could try?",
  ],
  modules: [
    {
      key: "craft",
      name: "Sentences and style",
      description: "Writing clearly at the sentence level.",
      items: [
        ["Clear sentences", 'skill', "Saying one thing at a time, in plain words."],
        ["Active voice", 'technique', "Making the doer of an action the subject of the sentence.", ["Clear sentences"]],
        ["Concrete detail", 'technique', "Using specific images and facts instead of vague statements.", ["Clear sentences"]],
        ["Editing and cutting", 'skill', "Removing what does not earn its place.", ["Clear sentences"]],
        ["Finding your voice", 'skill', "Noticing the choices that make your writing sound like you.", ["Concrete detail", "Editing and cutting"]],
      ],
    },
    {
      key: "structure",
      name: "Structure",
      description: "Shaping a whole piece.",
      items: [
        ["Starting with a point", 'concept', "Knowing what you want the reader to take away before you begin."],
        ["Outlining", 'technique', "Planning the order of ideas before drafting.", ["Starting with a point"]],
        ["Openings and endings", 'technique', "Beginning so the reader keeps reading and ending so it lands.", ["Outlining"]],
        ["Paragraphs and flow", 'concept', "Grouping ideas and moving smoothly between them.", ["Outlining"]],
      ],
    },
    {
      key: "practice",
      name: "Practice and process",
      description: "Habits that keep you writing.",
      items: [
        ["Daily writing habit", 'skill', "Writing a little every day, even when it is rough."],
        ["Drafting without judging", 'technique', "Getting a rough version down before improving it.", ["Daily writing habit"]],
        ["Revision", 'skill', "Rewriting for structure first, then for sentences.", ["Drafting without judging", "Editing and cutting"]],
        ["Getting feedback", 'skill', "Asking readers useful questions and sorting out what to act on.", ["Revision"]],
      ],
    },
  ],
};
