import type { DomainPack } from './types';

export const fitnessPack: DomainPack = {
  key: "fitness",
  name: "Fitness",
  description: "Strength, endurance and recovery, built up in small consistent steps.",
  creationKinds: ["workout", "routine", "program", "test"],
  sessionFields: [{ key: "minutes_active", label: "Active minutes", type: 'number' }, { key: "effort", label: "Effort (1-10)", type: 'number' }],
  promptHints:
    "Domain: fitness. Favour small, repeatable sessions and gradual progress over big jumps. Mention rest and recovery. Do not give medical advice; suggest checking with a professional for injuries or health conditions.",
  tools: ['timer'],
  reflectionPrompts: [
    "What felt easier than last month?",
    "How did your body feel the day after?",
    "What got in the way of training, and how can you plan around it?",
    "What is one thing to change in next week’s sessions?",
  ],
  modules: [
    {
      key: "foundations",
      name: "Foundations",
      description: "Habits that make training work.",
      items: [
        ["Warm-up and mobility", 'technique', "Preparing joints and muscles before training, and keeping them moving freely."],
        ["Progressive overload", 'concept', "Gradually asking a little more of your body so it keeps adapting."],
        ["Rest and recovery", 'concept', "Why sleep and rest days are when the body actually gets stronger."],
        ["Consistency and routine", 'skill', "Training on a schedule you can keep up for months.", ["Rest and recovery"]],
      ],
    },
    {
      key: "strength",
      name: "Strength",
      description: "Moving weight well.",
      items: [
        ["Bodyweight basics", 'skill', "Push-ups, squats and planks done with good form.", ["Warm-up and mobility"]],
        ["The hinge, squat and press", 'concept', "The core movement patterns most strength training is built on.", ["Bodyweight basics"]],
        ["Form and technique", 'technique', "Moving with control to get results and avoid injury.", ["The hinge, squat and press"]],
        ["Building a simple program", 'skill', "Choosing exercises, sets and reps and tracking them.", ["Progressive overload", "The hinge, squat and press"]],
      ],
    },
    {
      key: "endurance",
      name: "Endurance and nutrition",
      description: "Lasting longer and fuelling the work.",
      items: [
        ["Walking and easy cardio", 'skill', "Building a base with low-effort, long sessions.", ["Consistency and routine"]],
        ["Intervals", 'technique', "Alternating hard and easy efforts to improve fitness quickly.", ["Walking and easy cardio"]],
        ["Heart rate and effort", 'concept', "Using heart rate or how hard it feels to pace a session.", ["Walking and easy cardio"]],
        ["Basic nutrition", 'concept', "Eating enough protein and energy to support training.", ["Rest and recovery"]],
        ["Hydration", 'concept', "Drinking enough before, during and after exercise."],
      ],
    },
  ],
};
