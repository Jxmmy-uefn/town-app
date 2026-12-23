// Draft rules, privacy notice and terms. These are starting drafts written for a
// small invite-only beta. Have them checked by someone who knows the law where
// you live before the app opens to the public or goes on the app stores, and
// fill in the contact email.

export const CONTACT_EMAIL = '(contact email coming soon)';
export const LEGAL_UPDATED = 'December 2026';

export type LegalSection = { heading: string; body: string[] };

export const TOWN_RULES: LegalSection[] = [
  {
    heading: 'Be a good neighbor',
    body: ['Be kind. No bullying, teasing, hate or harassment.', 'Keep it friendly for everyone 13 and up.'],
  },
  {
    heading: 'Keep personal info private',
    body: [
      "Never share your real name, address, school, phone number, passwords or social media, and don't ask for anyone else's.",
      "Chat in town uses preset phrases only, so there's no way to type personal info. Usernames and rooms count too.",
    ],
  },
  {
    heading: 'Play fair',
    body: [
      'No cheating, hacking or using bugs. If you find a bug, report it instead.',
      'One account per person. Trading accounts or coins for real money is not allowed.',
    ],
  },
  {
    heading: 'If something feels wrong',
    body: [
      "Tap any player's buddy to report or block them. Blocking hides them from you right away, and they can't message you, send you postcards or visit your room.",
      'Moderators read every report. Breaking the rules can mean a warning, a mute, a new username or losing your account.',
    ],
  },
];

export const PRIVACY_NOTICE: LegalSection[] = [
  {
    heading: 'What this covers',
    body: [
      'This notice explains what the town app collects, why, and what you can do about it. The app is for people 13 and older.',
    ],
  },
  {
    heading: 'What we collect',
    body: [
      'Your email and password, to sign you in. Passwords are stored scrambled and nobody can read them.',
      "Your birth date, only to check you're 13 or older. Other players never see it.",
      'Your username, buddy look, coins, items, room, stickers and game scores, so the game works.',
      'Friends, preset-phrase messages, postcards and game challenges you send or get.',
      'Reports you file or that are filed about you, and any moderator actions, to keep the town safe.',
      'Your invite code, so we know how you joined the beta.',
    ],
  },
  {
    heading: "What we don't do",
    body: [
      'No ads, no selling or renting your information, and no tracking you across other apps or websites.',
      'No location tracking, contacts, camera or microphone.',
    ],
  },
  {
    heading: 'Who can see what',
    body: [
      'Other players can see your username, buddy, room (you choose who in Settings) and what you say in town.',
      'Only you and the friend you sent them to can see your messages and postcards. Moderators can see reports and the messages attached to them.',
    ],
  },
  {
    heading: 'Where it is stored',
    body: [
      'Data is stored with Supabase, a database service, on servers that may be outside your country. In demo mode nothing leaves your phone.',
    ],
  },
  {
    heading: 'Your choices',
    body: [
      'You can change your look, room privacy and blocked players at any time in Settings.',
      'You can delete your account in Settings. That deletes your profile, items, room, friends, messages and postcards right away. Reports about rule breaking may be kept for a short time to keep the town safe.',
      `Questions or requests: ${CONTACT_EMAIL}.`,
    ],
  },
];

export const TERMS: LegalSection[] = [
  {
    heading: 'Using the town',
    body: [
      'You must be 13 or older to make an account. By making one you agree to these terms, the Town Rules and the Privacy Notice.',
      'The app is in an invite-only beta. Things may change, break or be reset while we build it.',
    ],
  },
  {
    heading: 'Your account',
    body: [
      "Keep your password secret. You're responsible for what happens on your account.",
      'Pick a username that follows the Town Rules. Moderators can change names that break them.',
    ],
  },
  {
    heading: 'Coins and items',
    body: [
      "Coins and items are part of the game. They aren't real money, can't be cashed out and can't be bought with real money. They may be adjusted to fix bugs or cheating.",
    ],
  },
  {
    heading: 'Moderation',
    body: [
      'We may warn, mute, rename, clear rooms, or suspend or delete accounts that break the rules or put others at risk.',
    ],
  },
  {
    heading: 'The fine print',
    body: [
      'The app is provided as it is, without promises that it will always work. You can stop using it and delete your account at any time.',
      'This is an original game inspired by classic online town games. It is not connected to General Mills or the original Millsberry.',
      `Questions: ${CONTACT_EMAIL}.`,
    ],
  },
];
