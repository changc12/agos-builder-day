# AGoS Builder Day: Project Brief

Written during Supabase Builder Day. Phone-width web app: a fitness game where a mysterious "System" assesses the player, reveals their stats, and assigns their first quest.

## Stack
- Vite + React + TypeScript + Tailwind (Vite plugin). Single page, screens switched by state, max-w-sm centered.
- Supabase JS client, keys from `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Anon key only in the front end.
- Commit after every screen.

## Look and voice
- The real world is the game; the only character is the System, an operating system that assesses, ranks and assigns.
- Short, cold, clinical messages: "Player detected." "Trial complete. Result logged." "Weakness detected: left lateral stability." Never over-explains.
- Near-black background, glowing cyan-bordered panels, monospaced text, alerts that slide in, results that log line by line.
- No fantasy. Original wording and design only, nothing borrowed from any anime, manga or game.

## Flow
1. **Boot:** "Player detected. Baseline unknown." Inputs: name, days per week, equipment, cardio machine (rower/bike/run). Big **Load sample player** button.
2. **No pre-trial questions.** The pain and hard-cardio questions were removed; Boot goes straight to the trials. Every player gets the standard protocol (all-out final trial). "This hurt" on each trial and "Skip, seal stat" on the final trial remain.
3. **Assessment, five trials,** one per screen, each with a short instruction, stop rule, timer/counter with **Fast forward**, a typed-result input, and a "This hurt" button (skips, marks the stat "?").
   1. Toe touch: a level pick only, no timer: palms flat / fingertips to floor / fingertips to mid-shin / fingertips to knees.
   2. Wall angel: a static position check, pass/fail, no timer, counter, slides or reps. Stand with your back against the wall, arms in a goalpost position; pass = the back of your head, upper back, butt, elbows and wrists all touch the wall at the same time without your low back arching off it.
   3. Side plank: seconds, left and right (stop when hips drop).
   4. Push-ups: reps to standard (chest to a rolled towel, straight body, lock out; set ends at first bad rep). Can't do one = incline.
   5. Final Calibration (boss): 1-mile run, all-out. Enter the mile time as mm:ss (a minutes field and a seconds field, no timer). Gentle version: walk or jog the mile at talking pace and enter the time. "Skip, seal stat" is always available.
4. **Status Window:** rank E–S per stat, radar chart, "Estimated" label, weaknesses as alerts, untested stats shown as "?" Sealed.
5. **Directive select (goal chosen only here):** "Baseline established. Choose your path." Button: "Lock in path". Players see the word "path" everywhere; the code and the `directive` database column keep the name directive. Strength, Power, Muscular Endurance, Aerobic Base, Aerobic Power, each showing the stat it raises and the player's current rank. Optional: Build muscle / Lose fat / None.
6. **Daily Quest:** hard-coded session for the chosen directive. Blocks: Prep (drills for weaknesses), Primary, Accessory, Conditioning. Quest log opens with "Path locked: Strength." Prep drill for Limited overhead reach: "Wall angel hold, 3 × 20 s" (static). Aerobic Power intervals are a run with a target from mile pace: 4 × 4 min at 5–10 s per 400 m faster than mile time ÷ 4.

## Scoring (placeholders, tune later)
- Mobility: toe touch palms A, fingertips B, mid-shin D, knees E; wall angel pass A, fail E; average rounded down.
- Stability (weaker side plank, s): ≥90 A, 60–89 B, 45–59 C, 30–44 D, <30 E.
- Strength (Push), push-ups: ≥30 A, 20–29 B, 10–19 C, 1–9 D, incline E.
- Aerobic Power (mile time): under 6:30 A, 6:30–7:59 B, 8:00–9:29 C, 9:30–11:29 D, 11:30 or slower E.
- Stamina, Power, Strength (Squat): "?" Sealed. S is not reachable at onboarding.
- Aerobic Base: "Baseline set" from the gentle final trial, otherwise "?" Sealed. After a gentle final trial, Aerobic Power is "?" Sealed.
- Directive → stat raised: Strength → Strength (Push) and (Squat); Power → Power; Muscular Endurance → Stamina; Aerobic Base → Aerobic Base; Aerobic Power → Aerobic Power. Stability is a foundation stat raised by Prep, not by a directive.

Weaknesses: toe touch mid-shin or worse → Limited hinge mobility. Wall angel fail → Limited overhead reach. Side plank gap >10% or >5 s → Lateral stability asymmetry (name the weaker side). Weaker side <45 s → Trunk endurance deficit.

Sample player: "Load sample player" fills everything except the name (the player types it; a name is required to start) and randomizes the trial results each time: toe touch any level, wall angel pass or fail, side plank 20–100 s per side (sometimes uneven), push-ups 0–40, mile 5:45–13:00. The fixed set (mid-shin, wall angel fail, side plank L 52 / R 38, 14 push-ups, mile 8:40) is kept for the `#status`-style demo jumps and tests.

## Supabase
Tables: `players` (id, name, days_per_week, equipment jsonb, cardio_machine, directive, body_comp_goal, created_at), `trial_results` (id, player_id, trial, value jsonb, pain bool, created_at), `stats` (player_id, stat, rank, status). Save after the assessment and after directive select. Provide the SQL to paste into the Supabase SQL editor (with RLS policies allowing anon insert/select for the demo).

## Priority if short on time
Boot + sample player → trials → Status Window → save to Supabase → directive → quest. The Status Window matters most.
