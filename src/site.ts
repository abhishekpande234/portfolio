// Everything on the home page that is not a project lives here.
// Source of truth: the resume. Change a fact here and it changes everywhere.

export const person = {
  name: 'Abhishek Pande',
  role: 'Flutter developer / mobile product engineer',
  pitch: '4+ years, Android and iOS, from requirements to store release.',
  city: 'Bengaluru',
  country: 'IN',
  email: 'abhishekpande234@gmail.com',
  linkedin: 'https://www.linkedin.com/in/abhishekpande234',
  // Derived from the snuggle_sync git remote. Confirm before launch.
  github: 'https://github.com/abhishekpande234',
  // Served from /public. Must not contain a phone number or home address.
  resume: '/abhishek-pande-resume.pdf',
} as const;

export type StoreLinks = { label: string; play?: string; apple?: string };

export type Job = {
  company: string;
  role: string;
  dates: string;
  place: string;
  bullets: string[];
  apps?: StoreLinks;
};

export const experience: Job[] = [
  {
    company: 'CarselonaDaily',
    role: 'Mobile Software Engineer',
    dates: 'Mar 2024 – Present',
    place: 'Bengaluru',
    bullets: [
      'I own production Flutter apps for Android and iOS, from requirements and architecture to release, monitoring and hotfixes.',
      'BLoC/Cubit with Clean Architecture and the repository pattern. REST with token refresh, caching and offline behaviour, plus real-time sync for operational job workflows.',
      'Firebase Analytics, Crashlytics, FCM and Remote Config, with deep links and background tasks.',
      'Native bridges in Kotlin and Swift through Method and Event Channels. Admin panel and backend work alongside the mobile app.',
    ],
    apps: {
      label: 'Carselona',
      play: 'https://play.google.com/store/apps/details?id=com.carselonadaily.carselonacustomer',
      apple: 'https://apps.apple.com/in/app/carselona/id1550618291',
    },
  },
  {
    company: 'Capriole',
    role: 'Freelance Flutter Developer',
    dates: 'Sep 2023 – Jan 2024',
    place: 'Pune',
    bullets: [
      'End-to-end delivery: requirement gathering, technical planning, implementation, testing, stakeholder coordination and release.',
      'Reusable app flows, API and service integrations, analytics and KPI tracking.',
    ],
    apps: {
      label: 'Capriole',
      play: 'https://play.google.com/store/apps/details?id=com.capriole.user',
      apple: 'https://apps.apple.com/in/app/capriole/id6475628075',
    },
  },
  {
    company: 'Perla IT',
    role: 'Mobile Software Engineer',
    dates: 'Feb 2022 – Feb 2024',
    place: 'Nagpur',
    bullets: [
      'Cross-platform Flutter apps with Provider, including a WebSocket real-time chat.',
      'REST and third-party SDK integrations, production debugging, and Android and iOS releases.',
      'Localization for 5 additional languages.',
    ],
    apps: {
      label: 'Wysax',
      play: 'https://play.google.com/store/apps/details?id=ca.wysax.school_mobile_fe',
      apple: 'https://apps.apple.com/in/app/wysax/id1637039062',
    },
  },
];

export const education = [
  { degree: 'MCA', school: 'Pimpri Chinchwad College of Engineering, Pune', year: '2021' },
  { degree: 'BCA', school: 'Dr. Ambedkar College, Nagpur', year: '2018' },
];

export const skills: { group: string; items: string[] }[] = [
  { group: 'Flutter', items: ['Flutter', 'Dart', 'BLoC/Cubit', 'Provider'] },
  { group: 'Architecture', items: ['Clean Architecture', 'Repository pattern', 'Dependency injection', 'Modular architecture'] },
  { group: 'Data', items: ['REST', 'WebSockets', 'Token refresh', 'Offline support', 'Caching', 'Pagination'] },
  { group: 'Firebase and mobile', items: ['FCM', 'Crashlytics', 'Analytics', 'Remote Config', 'Deep links', 'Background tasks', 'Localization'] },
  { group: 'Native', items: ['Kotlin', 'Swift', 'Method and Event Channels'] },
  { group: 'Tools', items: ['Flutter DevTools', 'Performance profiling', 'Git and GitHub', 'Play Store and App Store releases'] },
];

export const about =
  "I'm a Flutter developer in Bengaluru. I like the whole path from a vague requirement to a release in the stores, including the unglamorous parts like token refresh and hotfixes. On the side I build my own apps to test ideas, like Snuggle Sync and Stet.";
