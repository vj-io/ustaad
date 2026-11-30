# PRD — Ustaad

## 1. Background

**Training gap**
- Formal vocational training among 15–59-year-olds is 4.2% (PLFS Annual Report 2025, MoSPI via PIB, 27 Mar 2026), up from 4.1% in 2023-24.
- For youth aged 15–29 it is 4.9% formal and 21.2% informal (Economic Survey).
- Two-thirds of Indians report no vocational training at all.

**Employer side**
- "Around a fourth" of MSMEs cite lack of skilled manpower as a major challenge (SIDBI, "Understanding the Indian MSME Sector: Progress and Challenges", May 2025, 2,097 MSMEs across 19 sectors).
- 80% of Indian employers report difficulty finding skilled talent, against a 74% global average (ManpowerGroup 2025 Talent Shortage Survey, more than 3,000 Indian employers).

**Scale**
- Madhya Pradesh has 61,88,715 MSMEs: 28.7 lakh Udyam-registered plus 33.2 lakh informal micro units on Udyam Assist (MSME Dashboard).
- Pithampur "currently provided employment to four to five lakh people" (CM Mohan Yadav, 2026).
- e-Shram had 31.89 crore unorganised workers registered as of 18 Aug 2026.

**Assessment bottleneck**
- Skyljo's launch press release (ANI/PNN, 27 Feb 2026) says 15,000+ ITIs run 2 million+ assessments a year and the system "struggles with scalability and standardization". This is a vendor claim; treat it as indicative.

## 2. Personas

- **Ramesh, 52.** Master CNC setter at a Pithampur auto-parts MSME. Speaks Malwi-accented Hindi. Retiring in 3 years.
- **Sunita, 23.** ITI fitter graduate on her second job. Has a smartphone. Has skills she can't prove.
- **Mr. Jain.** Owner of a 40-person unit. Loses about 2 weeks of productivity every time someone new joins, and gets rejections when a step is skipped.
- **Cluster officer.** Works at an industry association or MPSEDC. Needs to know where the skill gaps are.
- **Employer verifier.** HR at another factory who wants to check Sunita's claim in 10 seconds.
- **Judge.** Has 3 minutes, a phone, and no patience for slideware.

## 3. User stories

### P0
- As a master, I record a task and narrate in Hindi. Within 2 minutes I see a step list I can edit.
- As an owner or supervisor, I approve the SOP version. Approved versions can't be changed; edits create a new version.
- As a trainee, I ask "कैलिपर में ज़ीरो एरर कैसे चेक करें?" ("How do I check zero error on a caliper?") and get a spoken answer plus the master's clip of that step.
- As a trainee, I upload my attempt and get feedback for each step, with timestamps, in Hindi.
- As a supervisor, I confirm or override each step verdict with a reason, then issue the credential.
- As an employer, I scan the QR code and see a valid credential: the task, SOP version, date, issuer and evidence hash.
- As a judge, I run the Judge Test from the webcam.

### P1
- WhatsApp Cloud API intake for voice notes and videos
- Cluster heatmap
- Multi-plant support
- A "refresher" nudge when a new SOP version comes out

### P2
- Offline PWA capture
- An auto-generated quiz for each SOP
- Export to Skill India Digital / DigiLocker once APIs are available
- CBAM data-capture SOPs (see roadmap in BUSINESS_AND_IMPACT.md)

## 4. User journeys

**Master → SOP**
1. Opens Capture, picks or creates a task, sees the consent screen, taps record.
2. Narrates while working. Stops. Upload progress shows.
3. Steps appear as they are generated, each with the master's quote and a timestamp chip.
4. Supervisor edits, marks safety-critical steps, taps Approve. Version 1 is locked.

**Trainee → credential**
1. Opens the task, watches the SOP, asks the tutor questions by voice.
2. Taps "Take the test", records an attempt (60 seconds or less).
3. Sees a timeline: one coloured bar per step. Taps a bar to jump to that moment.
4. Supervisor reviews in the queue, confirms or overrides, taps Issue.
5. Trainee gets a credential card with a QR code.

**Employer → verify**
1. Scans the QR code. The public verify page shows Valid, Revoked or Tampered, plus the claims.

## 5. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| F1 | Upload or record video up to 200 MB / 5 min (MP4/WebM); trim | P0 |
| F2 | Capture agent outputs StepGraph JSON (schema in ARCHITECTURE.md) | P0 |
| F3 | SOP editor: reorder/edit steps, toggle `safety_critical`, set acceptance criteria; versioning; approval | P0 |
| F4 | Tutor: speech-to-text → retrieve from the approved SOP → answer (60 words or less) → text-to-speech; cites step plus clip | P0 |
| F5 | Assessor: per-step verdict in {observed, skipped, out_of_order, cannot_tell} with `t_start`/`t_end` and an evidence note | P0 |
| F6 | Deterministic scorer; any safety-critical skip = FAIL; any `cannot_tell` on a safety step = REVIEW | P0 |
| F7 | Supervisor confirm/override with mandatory reason; audit log | P0 |
| F8 | Issue JWT-VC (EdDSA); public `/verify/[id]` page; revocation | P0 |
| F9 | Judge Test mode with preloaded task and big-screen layout | P0 |
| F10 | Hindi/English UI toggle; all agent text in the user's language | P0 |
| F11 | Consent screen before any recording; consent stored append-only | P0 |
| F12 | Cost (₹) and latency badges on every assessment | P0 |
| F13 | Cluster heatmap (task × unit pass rates) | P1 |
| F14 | WhatsApp intake | P1 |

## 6. Non-functional requirements

- **Speed:** p95 grading time of 45 seconds or less for clips of 60 seconds or less; tutor round trip of 4 seconds or less.
- **Cost:** ₹5 or less per assessment, shown on screen.
- **Privacy:** consent before any recording (DPDP Act 2023); optional face blur; videos stored privately with signed URLs; data kept 180 days by default.
- **Accessibility:** voice-first; large touch targets; usable on a ₹8,000 Android phone over 4G.
- **Reliability:** if a model call fails, show "couldn't grade, please retry". Never show a made-up score.
- **Language:** Hindi is the default UI language. English is a toggle.

## 7. Screens

1. **Landing.** Pitch, "Try the Judge Test" button, login.
2. **Capture.** Record button, tip in Hindi ("हर कदम बोलते जाइए", "say each step out loud as you go"), framing guide overlay, upload progress, steps appearing as generated.
3. **SOP editor.** Video on the left; step cards on the right (title, quote, tools, safety badge, timestamp chip); Approve button; version label.
4. **Tutor.** Big mic button, chat bubbles, embedded clip that plays the cited step.
5. **Assess.** Record or upload, then a results timeline with a coloured bar per step (green observed / red skipped / amber out of order / grey can't tell). Clicking a bar jumps the video to that moment. Cost and latency badges. "AI suggestion" label.
6. **Review queue.** Supervisor sees pending assessments; confirm or override per step with a reason; Issue button.
7. **Credential.** Card with worker name, task, SOP version, date, issuer; QR code; download.
8. **Verify (public).** Valid / Revoked / Tampered banner plus claims. The disclaimer "Employer-attested skill evidence, not an NCVET certificate" is always visible.
9. **Cluster dashboard.** Heatmap of task × unit pass rates. "Synthetic data" label.
10. **Eval.** Golden-set results: agreement, safety recall, can't-tell rate, confusion matrix, known failures.
11. **Judge Test.** Big-screen layout: preloaded caliper task, webcam capture with 30-second cap, live progress, results timeline, spoken Hindi feedback, QR code.

## 8. KPIs

- **Demo:** grading time, per-step agreement, safety recall.
- **Pilot (targets, not yet measured):** time for a new hire to reach independence (target 40% shorter); first-pass yield; credentials issued; employer verifications.

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Video model gets a step wrong | Rubric derived from the master; "can't tell" allowed; human must confirm; golden-set evaluation published with failures |
| Phone video is poor (lighting, angle) | On-screen framing guide; cheap quality check before grading |
| "It's just Dozuki or Skyljo" | Show the complete loop, Hindi voice, MSME pricing and the worker-owned credential (see JUDGING_STRATEGY.md) |
| Live demo fails on venue Wi-Fi | Pre-recorded fallback clip; phone hotspot; cached results |
| Credential mistaken for an official certificate | Permanent label: "Employer-attested skill evidence, not an NCVET certificate" |
| Model IDs or API parameters changed | All model IDs in one config with env overrides; verify against docs on build day |

## 10. Assumptions

- Claude Code (Claude Max plan) does the building. Runtime AI calls (Gemini, Sarvam) are billed separately.
- The team films its own seed videos.
- One registered owner plus helpers, until the platform confirms team rules.

## 11. Releases

- **R0 (hackathon):** all P0 features.
- **R1 (30 days):** WhatsApp intake plus a pilot with 3 Pithampur units.
- **R2 (90 days):** cluster licence plus alignment with ITI/NCVET recognition of prior learning (RPL).
