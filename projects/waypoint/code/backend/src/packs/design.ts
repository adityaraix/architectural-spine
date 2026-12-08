import type { DomainPack } from './types';

export const designPack: DomainPack = {
  key: "design",
  name: "Design",
  description: "Layout, colour and type, and a habit of making and improving things.",
  creationKinds: ["poster", "logo", "layout", "mockup", "study"],
  sessionFields: [],
  promptHints:
    "Domain: visual design. Prefer small studies with one constraint (one typeface, two colours, one grid) over big projects. Suggest redesigning something that already exists to see what each choice changes.",
  tools: ['timer'],
  reflectionPrompts: [
    "What choice in your last piece did the most work?",
    "What looked wrong, and what fixed it?",
    "What did you notice in other people’s design this week?",
    "What constraint would push your next piece?",
  ],
  modules: [
    {
      key: "principles",
      name: "Core principles",
      description: "What makes a layout work.",
      items: [
        ["Contrast and emphasis", 'concept', "Making the most important thing stand out."],
        ["Alignment and grid", 'concept', "Lining things up so a layout feels organised."],
        ["Proximity and grouping", 'concept', "Placing related things together and unrelated things apart."],
        ["White space", 'concept', "Leaving room so a design can breathe.", ["Proximity and grouping"]],
        ["Visual hierarchy", 'concept', "Guiding the eye through a design in the order you intend.", ["Contrast and emphasis", "Alignment and grid"]],
      ],
    },
    {
      key: "colour_type",
      name: "Colour and type",
      description: "Two things that carry most of a design.",
      items: [
        ["Colour basics", 'concept', "Hue, saturation and brightness, and how colours relate."],
        ["Colour palettes", 'technique', "Choosing a small set of colours that work together.", ["Colour basics"]],
        ["Typography basics", 'concept', "Typefaces, sizes and spacing that make text readable."],
        ["Pairing typefaces", 'technique', "Combining two fonts so each has a clear job.", ["Typography basics"]],
      ],
    },
    {
      key: "process",
      name: "Process and tools",
      description: "Turning ideas into finished work.",
      items: [
        ["Sketching ideas", 'skill', "Trying many rough ideas quickly on paper."],
        ["A design tool", 'tool', "Getting comfortable with one tool for layout, such as Figma.", ["Alignment and grid"]],
        ["Redesigning something real", 'skill', "Remaking an existing design to learn what each choice does.", ["Visual hierarchy", "Pairing typefaces"]],
        ["Getting design feedback", 'skill', "Showing work early and asking what is unclear.", ["Sketching ideas"]],
      ],
    },
  ],
};
