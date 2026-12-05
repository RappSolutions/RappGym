# RappGym – Purpose

> DRAFT for owner review. Every statement here is either taken from the public /about page,
> README, LAUNCH.md or explicit owner decisions in the project history. Correct anything that is wrong.

## Why RappGym exists

RappGym lets a person spend less attention on recording a workout and more on doing it.
It started with Jonas Rapp's own workouts in a home gym (Gymstick HomeGym 3.0) and grew into
a tool others can use: browse illustrated exercises, plan workouts (manually or with AI),
run them the way you prefer, log every set and see what was actually done.

Core promise: **A plan that pushes you. Less remembering. More variety.**

- **A plan that pushes you:** a planned workout turns "maybe" into "now I do this". When the screen says
  what comes next, the user does it, often with a few extra reps to beat the plan. The plan is a commitment
  device, not a suggestion list. Planned targets must therefore always be visible during the workout,
  and doing more than planned must be as easy to record as doing exactly the plan.

- **Less remembering:** the app holds the numbers (last load, reps, sets, lap, time) so the user does not have to.
  This matters in general and especially with brain fatigue (see /about). It is a design driver, not a requirement for use.
- **More variety, whole body:** optional AI plans suggest exercises that fit the equipment at the chosen location,
  including ones the user would not usually choose. The goal is better all-round training, not repeating
  the last workout because it is familiar.
- **Truthful history:** what the log says happened is what happened. History is never rewritten.

## Who it is for

- The owner first: a developer/architect who trains regularly and wants a tool he actually likes using.
- People who train at a home gym, hotel gym or ordinary gym and want fast logging between sets.
- **Train the way you want:** linear (one exercise at a time, all its sets) and circuit (one set per exercise per lap)
  are equal first-class modes. No feature may work only in one of them unless it is inherently mode-specific.
- Not for: coaches managing clients, social sharing, nutrition, wearables integration (not decided; out of scope until the owner says otherwise).

## The situation the UI must handle

The user is mid-workout, tired, possibly out of breath, phone in one hand.
Consequences that apply to every screen used during training:

- The primary action of the moment is the easiest thing on screen to hit: largest tap target in its row,
  reachable with one thumb, never squeezed by surrounding content, with destructive actions kept away from it.
- Minimal typing; prefill from history and plan; one confirm per set.
- State survives leaving a drawer, locking the phone and reloading (runner recovery, stopwatch drafts).
- No numbers the user has to carry in their head between screens.

Outside training (planning, settings, statistics, admin): high information density,
categories collapsed by default, calm secondary actions.

## Business model (approved)

- Core logging, history and exports are free.
- Supporter: €4/month or €40/year. Adds private locations with own equipment and a higher, still finite, AI allowance.
- Purpose of payments: cover real external costs (AI requests, storage). Not built to get rich.
- Operated by Rapp Solutions AB.

## What success looks like

- Logging a set between two sets of exercise is faster than remembering it.
- The user does what the plan says, and sometimes more.
- After any number of months, the log is an exact, trustworthy record.
- Adding a language, exercise, category, piece of equipment or location never requires a code change.
