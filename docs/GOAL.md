# GOAL

## North star

Make one hour of a master's time produce a verified skill for 100 workers, and prove it live in under 3 minutes.

## Definition of done

All of these must be true:

1. The deployed URL works on a cold start in under 10 seconds (Vercel plus Supabase), and the judge login works.
2. The full loop runs live: capture → SOP approval → voice tutor → trainee assessment → supervisor confirmation → credential → public verify page.
3. Judge Test mode: a webcam or phone clip of the "Vernier caliper reading" task is graded with per-step timestamps in 45 seconds or less (p95).
4. Golden-set evaluation is published on `/eval` and in the README. Targets:
   - per-step verdict agreement with human labels: at least 85%
   - safety-critical skip recall: 100%
   - "can't tell" rate: 15% or less
5. Submission assets exist: a 15-slide deck matching the official template, a demo film of 3 minutes or less, an architecture diagram, and an impact case with sources.
6. All AI output is labelled as a suggestion. Nobody is certified without a human confirming.

## What winning looks like, criterion by criterion

The event publishes no judging weights. These criteria are inferred from Hack2skill's sister events and TiE's investor-heavy jury.

| Criterion (inferred) | What we show |
|---|---|
| Technical merit / AI use | Multiple agents, agentic video understanding, Hindi speech in and out, signed credentials, published evaluation |
| Innovation | The master's recording becomes the test (no fixed checklists) |
| Impact / scale | 4.2% formal training (PLFS 2025); e-Shram has 31.89 crore registrations; about 62 lakh MSMEs in MP alone |
| Alignment | Frontier 06's own words "MSME digitization" and "skilling", plus an Indore/Pithampur pilot story |
| Feasibility | Live deployed loop, cost per assessment shown on screen |
| Business (TiE jury) | Per worker per month pricing, cluster licences, employer verification fees |
| Presentation | The Judge Test moment and the 2036 Capsule story |

## Non-goals

- Replacing NCVET certification bodies or claiming legal certification status
- Face recognition of any kind
- AR glasses or special hardware
- Connecting to real MSDE, Skill India Digital or DigiLocker systems during the hackathon
- Real customer data: everything seeded is synthetic and labelled
