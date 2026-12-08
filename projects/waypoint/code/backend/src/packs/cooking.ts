import type { DomainPack } from './types';

export const cookingPack: DomainPack = {
  key: "cooking",
  name: "Cooking",
  description: "Knife skills, heat and flavour, toward cooking without a recipe.",
  creationKinds: ["recipe", "meal", "dish", "experiment"],
  sessionFields: [],
  promptHints:
    "Domain: cooking. Prefer cooking one simple dish well and repeating it with a variation over many different recipes. Mention food safety for meat, eggs and leftovers. Suggest tasting and adjusting as you go.",
  tools: ['timer'],
  reflectionPrompts: [
    "What dish turned out best this week, and why?",
    "What did you taste that needed something, and what did you add?",
    "What went wrong, and what was the cause?",
    "What could you make next time without looking at a recipe?",
  ],
  modules: [
    {
      key: "basics",
      name: "Kitchen basics",
      description: "Safe, steady habits in the kitchen.",
      items: [
        ["Knife skills", 'skill', "Holding a knife safely and cutting evenly."],
        ["Mise en place", 'technique', "Preparing and measuring everything before you start cooking."],
        ["Food safety", 'concept', "Storing, handling and cooking food so it is safe to eat."],
        ["Reading a recipe", 'skill', "Understanding steps and quantities before you begin.", ["Mise en place"]],
      ],
    },
    {
      key: "heat",
      name: "Heat and technique",
      description: "How cooking methods change food.",
      items: [
        ["Heat control", 'concept', "Choosing the right temperature for the job and adjusting it."],
        ["Sautéing and pan frying", 'technique', "Cooking quickly in a hot pan with a little fat.", ["Heat control", "Knife skills"]],
        ["Roasting", 'technique', "Cooking in the dry heat of an oven for browning and depth.", ["Heat control"]],
        ["Boiling and simmering", 'technique', "Cooking in water or stock, from pasta to soups.", ["Heat control"]],
        ["Cooking eggs", 'skill', "Scrambling, frying and boiling eggs the way you like them.", ["Heat control"]],
      ],
    },
    {
      key: "flavour",
      name: "Flavour",
      description: "Making food taste good.",
      items: [
        ["Seasoning with salt", 'concept', "Using salt at the right time and amount to bring out flavour."],
        ["Acid, fat and sweetness", 'concept', "Balancing tastes so a dish does not feel flat.", ["Seasoning with salt"]],
        ["Herbs and spices", 'concept', "Using fresh and dried flavourings and when to add them.", ["Seasoning with salt"]],
        ["Tasting and adjusting", 'skill', "Tasting as you go and fixing what is missing.", ["Acid, fat and sweetness"]],
        ["Cooking without a recipe", 'skill', "Building a meal from what you have and what you know.", ["Tasting and adjusting", "Sautéing and pan frying"]],
      ],
    },
  ],
};
