# Town App

A cozy town game for phones, inspired by the classic Millsberry. Players make an avatar, earn coins in arcade minigames, buy clothes and furniture, and decorate a house their friends can visit. "Town App" is a working name until the real one is picked.

Built with [Expo](https://expo.dev) (React Native) for Android and iPhone, and [Supabase](https://supabase.com) for accounts and data.

## Try it on your phone

1. Install **Expo Go** from the Google Play Store.
2. Install [Node.js](https://nodejs.org) (the LTS version) on your computer.
3. In this folder, run:

   ```bash
   npm install
   npx expo start
   ```

4. Scan the QR code it shows with Expo Go. Your phone and computer need to be on the same Wi-Fi.

With no server set up, the app opens in **demo mode**. Everything works, and your coins, items and room are saved on your phone only.

## Go live: connect a server (Supabase)

Demo mode needs nothing. To let real people sign up, friend each other and see each other in town, connect a free Supabase project. This takes about 15 minutes.

1. **Make the project.** Go to [supabase.com](https://supabase.com), sign up, and click **New project**. Pick any name, make up a database password (save it somewhere), pick the region closest to you, and click **Create**. Wait a minute or two for it to finish.
2. **Build the database.** In the left menu, open **SQL Editor**. For each file below, in this order: open the file from your town-app folder in Notepad, copy everything, paste it into a new query in the SQL Editor, and click **Run**. Each should say "Success".
   1. `supabase/migrations/20261026000000_init.sql`
   2. `supabase/migrations/20261125000000_daily_loop.sql`
   3. Any other files in `supabase/migrations/`, oldest date first (the date is the start of the name)
   4. `supabase/seed.sql`
3. **Make your first invite code.** The town is invite-only during the beta. In a new SQL Editor query, run:

   ```sql
   insert into public.invite_codes (code, max_uses, note) values ('FOUNDER1', 5, 'me and my testers');
   ```

4. **Connect the app.** In Supabase, open **Project Settings → API Keys** (or **Connect** at the top). Copy the **Project URL** and the **publishable** key (older projects call it the **anon** key). In your town-app folder, make a copy of `.env.example` named `.env.local`, and paste them in after the `=` signs. Never put the **secret** or **service_role** key in the app.
5. **Restart the app** (`Ctrl+C`, then `npx expo start`) and sign up in Expo Go with the code `FOUNDER1`.
6. **Make yourself the admin.** Back in the SQL Editor, run this with your username:

   ```sql
   update public.profiles set role = 'admin' where username = 'YourUsername';
   ```

   Restart the app. You'll now see the **Moderator Desk** at Town Hall, where you can read reports, mute or ban, and make invite codes for friends.

When you're ready to open sign-up to everyone, run `update public.app_settings set invite_only = false;`. Before a public launch or app store release, have the draft Town Rules, Privacy Notice and Terms (`src/constants/legal.ts`) checked, and add a real contact email there.

## What's where

| Path | What it is |
| --- | --- |
| `src/app/` | Screens. Each file is a screen; `index.tsx` is the town map. |
| `src/constants/places.ts` | The places on the town map and where they sit. |
| `src/games/` | Rules for the minigames, kept separate from the screens so they can be tested. |
| `src/constants/items.ts` | Shop items and their placeholder emoji art. |
| `src/lib/daily-logic.ts` | Rules for the Daily Loop: Gumball Machine prizes and odds, daily chores, the Food bar and Snack Shack menu. |
| `src/lib/sticker-logic.ts` | Sticker Book stickers and where the hidden sticker is each fortnight. |
| `src/lib/party-logic.ts` | The Monthly Party calendar and each party's free gift. |
| `src/lib/bulletin-logic.ts` | The Bubble Bulletin, the weekly newspaper at Town Hall. |
| `src/lib/town-life.tsx` | Daily Loop progress (Food bar, chores, today's gumball turn, stickers), saved on the phone. |
| `src/lib/game-store.tsx` | Coins, items, your room and your avatar, saved on the phone in demo mode or in Supabase. |
| `src/lib/` (other files) | Sign-in, the Supabase client, the age check and coin payouts. |
| `tests/` | Tests for the game rules. Run them with `npm test`. |
| `supabase/migrations/` | Database tables and the rules for who can read and change what. |
| `supabase/seed.sql` | Starter shop items and chat phrases. |
| `src/lib/social.tsx` | Friends, chat, postcards, room visits, multiplayer games, reports and the Moderator Desk, against Supabase or pretend neighbors in demo mode. |
| `src/lib/presence.tsx` | Seeing other players walk and chat in town, live. |
| `src/lib/social-logic.ts`, `src/lib/bubble-drop.ts` | Postcard designs, report reasons, the pretend neighbors and the Bubble Drop rules. |
| `src/constants/legal.ts` | Draft Town Rules, Privacy Notice and Terms. |
| `tests/db/` | Checks the database safety rules. Run `npx supabase start`, then `npm run test:db`. |

## Coming back every day

These were picked from a look at what kept players coming back to classic social games, with fair-play rules for a 13+ audience: nothing is lost when you skip a day, prizes and odds are shown openly, and nothing random is ever sold.

- **Today in Town** (the strip on the map): one free Gumball Machine turn a day, three small chores that pay 10 coins each plus a 20 coin bonus for all three, and your buddy's Food bar.
- **Snack Shack**: buy 2000s snacks to fill the Food bar, or work a 45-second shift in the *Order Up!* job for coins.
- **Sticker Book**: gumball stickers, plus one sticker hidden somewhere in town that moves every two weeks. Old spots come back around.
- **Monthly Parties**: once a month the map dresses up and everyone can pick up a free gift.
- **Town residents**: Blip, Gloria Glitter, Mayor Marbles, Skye and Chef Tater each hang out in one place, say something new every day, and ask for a snack. Bring it five times and they give you their own sticker.
- **Bloops**: adopt a free little jelly pet (preset names only). Playing with it on different days teaches it tricks, and it never gets sad when you're away.
- **Town Mysteries**: a light story case each month. Ask residents for clues around town, then make your guess at Town Hall. Wrong guesses cost nothing, and solving it earns a sticker.
- **Monthly Shop collections**: a themed set of 2000s clothes and furniture each month. Collections take turns, so each one comes back every few months.
- **The Bubble Bulletin**: a weekly newspaper at Town Hall with party news, shop news, a sticker clue, a joke and a tip.

If you set up Supabase before this was added, also run `supabase/migrations/20261125000000_daily_loop.sql` in the SQL Editor.

## Friends and playing together

- **Other players in town**: see everyone in the same part of town walk around, chat with preset phrases and emote. Tap someone's buddy to add them, visit their room, send a postcard, challenge them, report or block.
- **Friends and chat**: add friends by username at the Park, then chat with preset phrases.
- **Postcards**: eight 2000s designs and ten friendly messages to pick from. Up to 10 a day.
- **Room visits and Room of the Month**: visit rooms and give each one a sparkle a month. The room with the most sparkles wins a Golden Lava Lamp Trophy. You choose who can visit in Settings.
- **Games with friends**: Bubble Drop (take turns, four in a row wins) and Score Races (both play Catch or Fruit Match once, higher score wins). Just for fun, never for coins.

In demo mode, four pretend neighbors (GlitterBug, SkaterKai, PixelPenny and DJ_Dolphin) answer friend requests, write back, play games and wander the town, so all of this can be tried without a server. Demo mode also opens the Moderator Desk so you can look around it.

## Safety rules built into the database

- Players must be 13 or older and accept the Town Rules, Privacy Notice and Terms. During the beta they also need an invite code. Birth dates are never shown to other players.
- Coins only change through playing games (at most 50 per game and 500 per day) or buying items. Players can't edit their coin count directly.
- Players can only send preset phrases, everywhere: town chat, friend chat and postcards. There is no free typing between players.
- Chat, postcards and game challenges are for friends only, with daily limits. Muted or banned players can't send anything.
- Blocking someone unfriends them, ends your games, hides them in town and stops all contact. They aren't told.
- Anyone can report a player, message, postcard, room or username, and the server saves what was said with the report. Only moderators and admins can see reports.
- Moderators can warn, mute (up to 3 days), reset usernames and clear rooms. Only admins can ban or change roles. Every action is logged and the player is told why.
- Players choose who can visit their room, and can delete their account and everything in it from Settings.
