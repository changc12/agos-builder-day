# AGoS Builder Day

Phone-width fitness game. The System assesses the player, shows their stats, and assigns a first quest. The full brief is in [CLAUDE.md](CLAUDE.md).

## Run

```sh
npm install
npm run dev
```

## Supabase

1. Paste [supabase/schema.sql](supabase/schema.sql) into the Supabase SQL editor and run it.
2. Put the project keys in `.env`, then restart `npm run dev`:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

Without keys the app still runs and reports "Link offline" where it would have saved. The RLS policies in the schema are open to anyone with the anon key. They are for the demo only.

## Demo shortcuts

- **Load sample player** on the Boot screen fills the form except the name, and fills every trial with randomized results. Type a name to continue.
- Open the app at `#trial1` to `#trial9`, `#status`, `#directive`, `#quest` or `#complete` to land on that screen with the sample player. These jumps do not save to Supabase.

## Layout

- `src/screens/`: one file per screen, in flow order: Boot, Trials, StatusWindow, DirectiveSelect, DailyQuest. Players see a directive as a "path"; the code and the database column keep the name `directive`.
- `src/lib/scoring.ts`: rank thresholds and weakness rules (placeholders).
- `src/lib/quests.ts`: the hard-coded session for each directive.
- `src/lib/supabase.ts`: client and the two saves.
