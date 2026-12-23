// System diagrams for the case studies. Every box is a real class, module or service in the app.
// `col` is the column a box sits in. `routes` are journeys the reader can follow through the boxes.

export type Box = { id: string; col: number; name: string; what: string };
export type Route = { name: string; steps: { at: string[]; say: string }[] };
export type Architecture = { label: string; columns: { name: string; note: string }[]; boxes: Box[]; links: [string, string][]; routes: Route[] };

export const snuggleSync: Architecture = {
  label: 'Snuggle Sync system architecture',
  columns: [
    { name: 'On screen', note: 'Flutter, BLoC/Cubit' },
    { name: 'Rules', note: 'Pure Dart, no Firebase' },
    { name: 'Data layer', note: 'The only place that knows Firebase' },
    { name: 'Firebase', note: 'Security rules and TypeScript' },
  ],
  boxes: [
    { id: 'canvas', col: 0, name: 'Canvas screen', what: 'Paints your own stroke straight away and everyone’s strokes from the shared stream. It repaints through a small ChangeNotifier, so a moving finger never rebuilds the screen.' },
    { id: 'features', col: 0, name: 'Moods, notes, hugs', what: 'Countdowns, daily questions, shared notes, moods and virtual hugs. Each is its own feature with the same three layers.' },
    { id: 'widget', col: 0, name: 'Home-screen widgets', what: 'Glance on Android, WidgetKit on iOS. The picture is drawn from the live strokes, never from an old screenshot.' },
    { id: 'buffer', col: 1, name: 'Stroke chunk buffer', what: 'Collects points and lets a batch go after 24 points or 200 ms, whichever comes first.' },
    { id: 'render', col: 1, name: 'Canvas render model', what: 'The heart of the app. It drops cleared strokes, hides undone ones and sorts the rest by server time. Every phone runs it, so every phone paints the same picture.' },
    { id: 'ports', col: 1, name: 'Repository interfaces', what: 'What a feature needs, in the app’s own words. Screens and rules can be tested without a backend.' },
    { id: 'repo', col: 2, name: 'Canvas repository', what: 'Checks the connection before every write. Online goes to the database, offline goes to the queue. The screen does not need to know which.' },
    { id: 'queue', col: 2, name: 'Offline queue', what: 'Kept on the phone with Hive, so it survives a restart. Each edit remembers which version of the canvas it was drawn on.' },
    { id: 'calls', col: 2, name: 'Function and Firestore sources', what: 'Reads stream from Firestore. Changes go through Cloud Functions, never straight from the phone.' },
    { id: 'rtdb', col: 3, name: 'Realtime Database', what: 'Live strokes, chunks, undo events and who is here. It stamps each stroke with server time. Rules make a chunk write-once.' },
    { id: 'functions', col: 3, name: 'Cloud Functions', what: 'TypeScript. Invites, moods, notes and reminders, plus a job every 15 minutes that folds old strokes into a baseline with the same ordering rule.' },
    { id: 'store', col: 3, name: 'Firestore and Storage', what: 'Profiles, spaces, notes, countdowns and saved pictures.' },
    { id: 'fcm', col: 3, name: 'Push messages', what: 'Tells the other phone that something changed. The phone then reads the real canvas, so a late message still ends on the right picture.' },
  ],
  links: [
    ['canvas', 'buffer'], ['buffer', 'repo'], ['repo', 'rtdb'], ['repo', 'queue'], ['queue', 'rtdb'], ['repo', 'render'], ['render', 'canvas'],
    ['canvas', 'ports'], ['features', 'ports'], ['ports', 'calls'], ['calls', 'functions'], ['calls', 'store'], ['functions', 'store'], ['functions', 'rtdb'], ['functions', 'fcm'],
    ['fcm', 'widget'], ['render', 'widget'],
  ],
  routes: [
    {
      name: 'Follow a stroke',
      steps: [
        { at: ['canvas'], say: 'You draw. The line appears in the same frame.' },
        { at: ['canvas', 'buffer', 'repo'], say: 'Points leave in batches of 24, or every 200 ms. Each has a fixed key.' },
        { at: ['repo', 'rtdb'], say: 'The database stores it and adds the server’s time.' },
        { at: ['rtdb', 'repo', 'render'], say: 'Both phones receive it and run the same ordering rule.' },
        { at: ['render', 'canvas'], say: 'Both phones paint the same picture.' },
      ],
    },
    {
      name: 'Lose the network',
      steps: [
        { at: ['canvas', 'buffer', 'repo'], say: 'You keep drawing with no signal. Nothing on screen changes.' },
        { at: ['repo', 'queue'], say: 'Each edit is saved on the phone with the canvas version it belongs to.' },
        { at: ['queue', 'rtdb'], say: 'Back online, the queue replays in order.' },
        { at: ['rtdb', 'queue'], say: 'If someone cleared the canvas meanwhile, it stops there.' },
        { at: ['canvas'], say: 'You choose: put your strokes on the new canvas, or drop them.' },
      ],
    },
    {
      name: 'Update a widget',
      steps: [
        { at: ['canvas', 'ports', 'calls'], say: 'After a stroke, the drawing phone asks for a quiet update.' },
        { at: ['calls', 'functions', 'fcm'], say: 'A function sends a silent push to the partner.' },
        { at: ['fcm', 'widget'], say: 'The push only says “something changed”.' },
        { at: ['rtdb', 'repo', 'render', 'widget'], say: 'The phone reads the live strokes and redraws the widget itself.' },
      ],
    },
  ],
};

export const stet: Architecture = {
  label: 'Stet for Android system architecture',
  columns: [
    { name: 'Ways in', note: 'Kotlin, Jetpack Compose' },
    { name: 'Conversation', note: 'core/, pure Kotlin' },
    { name: 'Decisions', note: 'core/, pure Kotlin' },
    { name: 'The phone', note: 'Android adapters' },
  ],
  boxes: [
    { id: 'voice', col: 0, name: 'Voice screen', what: 'Listens with on-device speech recognition, joins pauses together and works out by itself when you have finished.' },
    { id: 'desk', col: 0, name: 'Desk and drawer', what: 'One box to type into, and everything Stet is keeping for you.' },
    { id: 'quick', col: 0, name: 'Widget, tile, shortcut', what: 'Ways to start talking without opening the app first.' },
    { id: 'talk', col: 1, name: 'Conversation', what: 'Acts when it is sure and says what it did. Asks one short question when it is not. Everything can be undone.' },
    { id: 'splitter', col: 1, name: 'Intent splitter', what: 'Cuts a sentence where a new thing starts, then names each part: memory, reminder, event, question or command.' },
    { id: 'capture', col: 2, name: 'Parser and lifecycle', what: 'Turns a sentence into a subject, a detail and a lifetime. It asks the phone’s own AI first where there is one. Rules check the answer and take over if it fails.' },
    { id: 'plan', col: 2, name: 'Planner and time picker', what: 'Finds a half hour near the time that suits the task, clear of your calendar and your sleep. It always gives a reason.' },
    { id: 'search', col: 2, name: 'Search by meaning', what: 'Compares meaning and exact words together, then answers with your own sentence turned around.' },
    { id: 'model', col: 3, name: 'On-device AI', what: 'Gemini Nano where the phone has it. The sentence encoder used for search is bundled with the app.' },
    { id: 'room', col: 3, name: 'Room database', what: 'Memories, plans and history. On the phone only.' },
    { id: 'keystore', col: 3, name: 'Keystore', what: 'Passwords, PINs and door codes. The database only ever holds a mask.' },
    { id: 'alarm', col: 3, name: 'Alarms and jobs', what: 'AlarmManager for reminders, WorkManager for clean-up.' },
    { id: 'calendar', col: 3, name: 'Phone calendar', what: 'Read to find busy times. Written only for meetings and appointments you ask for.' },
  ],
  links: [
    ['voice', 'talk'], ['desk', 'talk'], ['quick', 'voice'], ['talk', 'splitter'], ['splitter', 'capture'], ['splitter', 'plan'], ['talk', 'search'],
    ['capture', 'model'], ['capture', 'room'], ['capture', 'keystore'], ['capture', 'alarm'], ['plan', 'calendar'], ['plan', 'alarm'], ['plan', 'room'],
    ['search', 'model'], ['search', 'room'],
  ],
  routes: [
    {
      name: 'Plan three things',
      steps: [
        { at: ['voice', 'talk'], say: '“Call mom, pay the electricity bill and buy milk.”' },
        { at: ['talk', 'splitter'], say: 'One sentence becomes three reminders.' },
        { at: ['splitter', 'plan', 'calendar'], say: 'The planner checks what is already on your calendar.' },
        { at: ['plan', 'alarm'], say: 'Each reminder gets its own time and its own alarm.' },
        { at: ['talk', 'voice'], say: 'Stet reads the plan back. “Undo” takes it all away.' },
      ],
    },
    {
      name: 'Remember a place',
      steps: [
        { at: ['voice', 'talk', 'splitter'], say: '“My passport is in the blue bag.”' },
        { at: ['splitter', 'capture'], say: 'It is a memory, kept until it changes.' },
        { at: ['capture', 'room'], say: 'Saved on the phone. If you move it, the old place stays as history.' },
        { at: ['talk', 'search', 'room'], say: 'Later: “Where is my passport?” Search finds it by meaning.' },
        { at: ['talk', 'voice'], say: '“Your passport is in the blue bag.”' },
      ],
    },
    {
      name: 'Keep a secret',
      steps: [
        { at: ['desk', 'talk', 'splitter', 'capture'], say: '“The wifi password is…” is spotted as private.' },
        { at: ['capture', 'keystore'], say: 'The secret itself is encrypted in the Keystore.' },
        { at: ['capture', 'room'], say: 'The database only stores dots.' },
        { at: ['desk'], say: 'Seeing it again asks for your fingerprint or screen lock.' },
      ],
    },
  ],
};
