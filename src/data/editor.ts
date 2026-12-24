// Small lists the editor shows around the pages.

// The Problems panel: known issues in my own apps, each linked to the sentence that explains it.
// `find` must be words from that page. `npm test` checks that they still are.
export const problems = [
  { file: 'snuggle-sync', text: 'Chunk sizes are starting values, not tuned on real devices yet', find: 'I have not tuned them' },
  { file: 'snuggle-sync', text: 'The Clear button shows for people the server will refuse', find: 'The Clear button is visible' },
  { file: 'snuggle-sync', text: "The push that refreshes a partner's widget is not deployed yet", find: 'not deployed yet' },
  { file: 'stet', text: 'The rules still miss 2 of 16 test sentences', find: 'still miss two' },
  { file: 'stet', text: 'Gemini Nano is not measured yet, it needs a supported phone', find: 'Gemini Nano reports' },
];

export const demos = [
  { file: 'snuggle-sync', name: 'Shared canvas', text: 'Draw on one phone and the other follows.', at: '.canvas-demo' },
  { file: 'snuggle-sync', name: 'Same picture', text: 'Break the ordering of a drawing, then fix it with the real rule.', at: '.same' },
  { file: 'stet', name: 'Say it once', text: 'Type a messy sentence and watch it become a plan.', at: '.say' },
  { file: 'stet', name: 'Stet in 60 seconds', text: 'The film, with chapters and captions.', at: '.film' },
];

// How a skill is written about on the site, when that differs from its name.
export const skillWords: Record<string, string> = {
  'BLoC/Cubit': 'BLoC|Cubit',
  'Repository pattern': 'repositor(?:y|ies)',
  'Modular architecture': 'feature-first|modular|module',
  REST: '\\bREST\\b',
  WebSockets: 'WebSocket',
  'Offline support': 'offline|no signal',
  FCM: 'FCM|push message|silent push',
  Localization: 'locali[sz]ation|two languages',
  'Method and Event Channels': 'Event Channels',
  'Performance profiling': 'profil',
  'Git and GitHub': 'GitHub',
  'Play Store and App Store releases': 'store release|Play Store and App Store|iOS releases|hotfixes',
};
