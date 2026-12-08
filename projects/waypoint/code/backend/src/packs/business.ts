import type { DomainPack } from './types';

export const businessPack: DomainPack = {
  key: "business",
  name: "Business",
  description: "Ideas, customers, money and the habits of running something of your own.",
  creationKinds: ["plan", "pitch", "offer", "experiment"],
  sessionFields: [],
  promptHints:
    "Domain: business. Prefer small real-world tests (talking to one customer, selling one thing) over planning. Suggest measuring what happened and deciding the next step. Do not give legal or financial advice; suggest a professional for contracts, tax or investments.",
  tools: ['timer'],
  reflectionPrompts: [
    "What did you learn from a real customer this week?",
    "What assumption did you test, and what happened?",
    "What took your time without moving things forward?",
    "What is the smallest next step?",
  ],
  modules: [
    {
      key: "ideas",
      name: "Ideas and customers",
      description: "Finding something people want.",
      items: [
        ["Finding a problem worth solving", 'concept', "Starting from a real need that people already have."],
        ["Talking to customers", 'skill', "Asking questions to learn what people actually do and want.", ["Finding a problem worth solving"]],
        ["Value proposition", 'concept', "Saying in one sentence who it is for and why it is better.", ["Talking to customers"]],
        ["Testing an idea cheaply", 'technique', "Checking demand before building everything.", ["Value proposition"]],
      ],
    },
    {
      key: "money",
      name: "Money",
      description: "Understanding how a business earns and spends.",
      items: [
        ["Revenue and costs", 'concept', "What comes in, what goes out and what is left."],
        ["Pricing", 'concept', "Choosing a price that covers costs and reflects value.", ["Revenue and costs"]],
        ["Basic bookkeeping", 'skill', "Recording income and expenses so you know where you stand.", ["Revenue and costs"]],
        ["Cash flow", 'concept', "Having money when bills are due, not just profit on paper.", ["Basic bookkeeping"]],
      ],
    },
    {
      key: "growth",
      name: "Selling and growing",
      description: "Reaching people and building habits.",
      items: [
        ["Marketing basics", 'concept', "Telling the right people that your offer exists.", ["Value proposition"]],
        ["Selling", 'skill', "Helping a customer decide, honestly and without pressure.", ["Talking to customers", "Pricing"]],
        ["Measuring results", 'skill', "Choosing a few numbers that show whether things are working.", ["Marketing basics"]],
        ["Prioritising your time", 'skill', "Choosing the few tasks that move the business forward.", ["Measuring results"]],
      ],
    },
  ],
};
