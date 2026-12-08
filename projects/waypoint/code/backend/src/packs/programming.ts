import type { DomainPack } from './types';

export const programmingPack: DomainPack = {
  key: 'programming',
  name: 'Programming',
  description: 'Fundamentals, working with code, and building and shipping small projects.',
  creationKinds: ['script', 'tool', 'app', 'exercise', 'snippet', 'library'],
  sessionFields: [],
  promptHints:
    'Domain: programming. Prefer small exercises the learner can run today over reading. Suggest building something tiny that uses the concept, and reading real code. Do not assume a specific language unless the learner named one.',
  tools: ['timer'],
  reflectionPrompts: [
    'What bug cost you the most time this week, and what would have found it sooner?',
    'What did you build or change that you could not have a month ago?',
    'What code did you read that taught you something?',
    'Which concept do you keep half-understanding and working around?',
  ],
  modules: [
    {
      key: 'fundamentals',
      name: 'Programming fundamentals',
      description: 'The core ideas every language shares.',
      items: [
        ['Variables and types', 'concept', 'Naming values and knowing what kind of thing each one is.'],
        ['Control flow', 'concept', 'Making decisions and repeating work with conditions and loops.', ['Variables and types']],
        ['Functions', 'concept', 'Packaging a piece of logic so it can be named, reused and tested.', ['Control flow']],
        ['Data structures', 'concept', 'Lists, maps and sets: choosing the right container for your data.', ['Variables and types']],
        ['Debugging', 'skill', 'Finding why code misbehaves by forming and testing a guess.', ['Functions']],
        ['Reading error messages', 'skill', 'Treating an error as information about what went wrong and where.', ['Debugging']],
      ],
    },
    {
      key: 'practice',
      name: 'Working with code',
      description: 'The habits that make code safe to change.',
      items: [
        ['The command line', 'skill', 'Navigating, running and automating things from a terminal.'],
        ['Version control with Git', 'skill', 'Recording changes, undoing mistakes and working on branches.', ['The command line']],
        ['Testing', 'technique', 'Writing checks that tell you quickly when something breaks.', ['Functions']],
        ['Refactoring', 'technique', 'Improving how code is organised without changing what it does.', ['Testing']],
        ['Reading other people\'s code', 'skill', 'Finding your way around code you did not write.', ['Functions']],
      ],
    },
    {
      key: 'building',
      name: 'Building software',
      description: 'From a working idea to something other people can use.',
      items: [
        ['APIs and HTTP', 'concept', 'How programs talk to each other over the network.', ['Functions']],
        ['Databases', 'concept', 'Storing data durably and asking questions of it.', ['Data structures']],
        ['Software design', 'concept', 'Splitting a program into parts that are easy to understand and change.', ['Refactoring']],
        ['Deploying a project', 'skill', 'Putting a project on a server so it runs somewhere other than your laptop.', ['Version control with Git', 'APIs and HTTP']],
        ['Building a small project', 'technique', 'Making something complete and tiny, to join the pieces together.', ['Databases', 'APIs and HTTP']],
      ],
    },
  ],
};
