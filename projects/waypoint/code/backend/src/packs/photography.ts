import type { DomainPack } from './types';

export const photographyPack: DomainPack = {
  key: 'photography',
  name: 'Photography',
  description: 'Camera control, composition and editing, toward a style of your own.',
  creationKinds: ['photo', 'series', 'edit', 'study'],
  sessionFields: [{ key: 'photos_taken', label: 'Photos taken', type: 'number' }],
  promptHints:
    'Domain: photography. Suggest shooting exercises with a clear constraint (one lens, one subject, one hour) and reviewing the results. Photographers or photos the learner names are things to analyse for light, composition and editing choices, not to imitate.',
  tools: ['timer'],
  reflectionPrompts: [
    'Which photo from this week would you keep, and what makes it work?',
    'What did the light do that you did not expect?',
    'What did you do on autopilot that you could do on purpose?',
    'Which edit changed a photo for the better, and what did it change?',
  ],
  modules: [
    {
      key: 'camera',
      name: 'Camera basics',
      description: 'Controlling exposure.',
      items: [
        ['Exposure triangle', 'concept', 'How aperture, shutter speed and ISO together decide how bright a photo is.'],
        ['Aperture and depth of field', 'concept', 'How the lens opening controls brightness and how much of the scene is sharp.', ['Exposure triangle']],
        ['Shutter speed and motion', 'concept', 'Freezing or blurring movement by choosing how long the shutter stays open.', ['Exposure triangle']],
        ['ISO and noise', 'concept', 'Raising sensitivity to shoot in the dark, and the grain it costs.', ['Exposure triangle']],
        ['Metering and exposure compensation', 'technique', 'Reading the light and nudging the camera when it guesses wrong.', ['Exposure triangle']],
      ],
    },
    {
      key: 'composition',
      name: 'Composition and light',
      description: 'Deciding what goes in the frame and how it is lit.',
      items: [
        ['Rule of thirds', 'concept', 'Placing subjects off-centre along an imagined grid for balance.'],
        ['Leading lines', 'technique', 'Using lines in the scene to pull the eye toward the subject.'],
        ['Framing', 'technique', 'Using elements in the scene to surround the subject.', ['Rule of thirds']],
        ['Direction and quality of light', 'concept', 'How hard or soft light, and where it comes from, changes a subject.'],
        ['Colour and contrast', 'concept', 'Using colour relationships and light-dark differences to direct attention.', ['Direction and quality of light']],
      ],
    },
    {
      key: 'editing',
      name: 'Editing',
      description: 'Developing photos after you take them.',
      items: [
        ['RAW versus JPEG', 'concept', 'What each file keeps, and why RAW gives you room to edit.'],
        ['Basic adjustments', 'technique', 'Exposure, contrast, highlights and shadows: the edits behind most good photos.', ['RAW versus JPEG']],
        ['Cropping and straightening', 'technique', 'Improving a frame after the fact by choosing what to keep.', ['Rule of thirds']],
        ['Colour grading', 'technique', 'Shifting colour toward a mood, deliberately and consistently.', ['Basic adjustments', 'Colour and contrast']],
        ['Developing a personal style', 'skill', 'Noticing what you keep choosing, and choosing it on purpose.', ['Colour grading', 'Framing']],
      ],
    },
  ],
};
