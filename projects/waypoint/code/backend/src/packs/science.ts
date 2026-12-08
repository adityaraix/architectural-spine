import type { DomainPack } from './types';

export const sciencePack: DomainPack = {
  key: "science",
  name: "Math & Science",
  description: "Core ideas in maths and science, built up from the ground.",
  creationKinds: ["problem set", "experiment", "summary", "proof"],
  sessionFields: [{ key: "problems_solved", label: "Problems solved", type: 'number' }],
  promptHints:
    "Domain: maths and science. Prefer working a few problems over rereading. Suggest explaining an idea in your own words and checking it with a worked example. Ask which topic and level the learner is at before assuming.",
  tools: ['timer'],
  reflectionPrompts: [
    "What idea finally made sense this week, and what made it click?",
    "Which problem did you get wrong, and what was the mistake?",
    "What can you explain to someone else now?",
    "What are you still unsure about?",
  ],
  modules: [
    {
      key: "maths",
      name: "Maths foundations",
      description: "The tools most other topics use.",
      items: [
        ["Arithmetic and fractions", 'concept', "Working confidently with numbers, fractions and percentages."],
        ["Algebra basics", 'concept', "Using letters for unknowns and solving simple equations.", ["Arithmetic and fractions"]],
        ["Functions and graphs", 'concept', "How one quantity depends on another, and how to draw it.", ["Algebra basics"]],
        ["Probability and statistics", 'concept', "Measuring chance and summarising data.", ["Arithmetic and fractions"]],
        ["Introduction to calculus", 'concept', "Rates of change and areas, the ideas behind change over time.", ["Functions and graphs"]],
      ],
    },
    {
      key: "method",
      name: "Thinking like a scientist",
      description: "How scientific knowledge is built.",
      items: [
        ["The scientific method", 'concept', "Asking a question, testing it and learning from the result."],
        ["Units and measurement", 'concept', "Measuring carefully and keeping units straight."],
        ["Reading graphs and data", 'skill', "Spotting trends and being careful about what data can show.", ["Units and measurement"]],
        ["Designing a fair test", 'skill', "Changing one thing at a time to see its effect.", ["The scientific method"]],
      ],
    },
    {
      key: "subjects",
      name: "Core subjects",
      description: "A first look at the big areas.",
      items: [
        ["Forces and motion", 'concept', "How things move and why, from Newton’s laws.", ["Algebra basics"]],
        ["Energy", 'concept', "How energy changes form but is never lost.", ["Forces and motion"]],
        ["Atoms and chemistry basics", 'concept', "What matter is made of and how substances react."],
        ["Cells and living things", 'concept', "The basic unit of life and how organisms work."],
        ["Solving problems step by step", 'skill', "Writing down what you know, choosing a method and checking the answer.", ["Algebra basics"]],
      ],
    },
  ],
};
