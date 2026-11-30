# Ustaad — impact case

**Frontier 06 — The Rise of New India** (MSME digitization + skilling, starting with Indore and Madhya Pradesh)

## The problem, with sources

| Fact | Source |
|---|---|
| Only **4.2%** of Indians aged 15–59 have formal vocational training (4.1% in 2023-24; 30.6% informal; 65.3% none) | PLFS Annual Report 2025, MoSPI via PIB (27 Mar 2026); PLFS 2023-24 |
| Youth 15–29: 4.9% formal, 21.2% informal training | Economic Survey |
| About a fourth of MSMEs cite lack of skilled manpower as a major challenge (2,097 MSMEs, 19 sectors) | SIDBI, "Understanding the Indian MSME Sector: Progress and Challenges", May 2025 |
| 80% of Indian employers report difficulty finding skilled talent (global average 74%) | ManpowerGroup 2025 Talent Shortage Survey |
| Madhya Pradesh has **61,88,715 MSMEs** (28.7 lakh Udyam-registered + 33.2 lakh informal micro units) | MSME Dashboard (Udyam, state-wise) |
| Pithampur industrial area employs **4–5 lakh** people | CM Mohan Yadav statement, 2026 press coverage |
| e-Shram: 31.89 crore unorganised workers registered (18 Aug 2026) | e-Shram five-year coverage |
| 15,000+ ITIs run 2 million+ assessments a year and the system "struggles with scalability and standardization" | Skyljo launch press release, 27 Feb 2026 (vendor claim; indicative) |

In MSME factories, know-how lives in a few senior workers' heads and leaves when they retire. New hires learn by watching. Skills nobody wrote down cannot be taught at scale, cannot be tested consistently, and cannot be proven, so they do not earn the worker more pay or travel with them to a new job.

## What Ustaad changes

1. **Capture.** A master films one task (60–180 s) while narrating in Hindi. Ustaad turns it into a step list with the master's own words and timestamps; a supervisor approves it and the version locks.
2. **Teach.** Trainees ask questions by voice in Hindi; answers come only from the approved SOP and play the master's clip of that step.
3. **Test.** A trainee records an attempt; each step gets a verdict with a timestamp (observed / skipped / out of order / can't tell). Fixed code scores it; skipping a critical step is an automatic fail.
4. **Certify.** A supervisor confirms, and the worker receives a signed, verifiable credential (W3C VC 2.0, EdDSA) as a QR code any employer can check in 10 seconds.

The examiner is not a fixed checklist: it is the factory's own best worker. Every approved recording becomes the test.

## Who benefits

- **Workers:** portable, verifiable evidence of a skill they already have; free for masters and trainees, always.
- **Owners (MSMEs):** know-how kept when senior workers retire; faster onboarding; fewer rejections from skipped steps.
- **Cluster officers / associations:** a task × unit heatmap of where skill gaps are.
- **Hiring employers:** a 10-second check instead of a trial week.

## Impact model (targets, not measurements)

Nothing below is claimed until a pilot measures it.

- Time for a new hire to work independently: target 40% shorter.
- First-pass yield on documented tasks; credentials issued; employer verifications.
- North star: one hour of a master's time produces a verified skill for 100 workers.

## Business model

| Stream | Who pays | Price idea |
|---|---|---|
| MSME plan | Factory owner | ₹99 per worker per month |
| Cluster / state licence | Industry associations, MPSEDC, sector skill councils | Annual licence |
| Verification | Hiring employers | ₹20–50 per verification |
| Training cohorts | CSR funds | Per cohort |

Illustrative sizing (our assumption, not measured): 20 frontline workers × ₹99/month across India's ~4.9 lakh small and 37,042 medium enterprises ≈ ₹1,250 crore a year serviceable market. AI cost target: ₹5 or less per assessment, shown on screen.

## Go-to-market

1. Pithampur auto-component cluster: 3 pilot units (R1, 30 days, with WhatsApp intake).
2. Industry associations for cluster-wide rollout; cluster licence (R2, 90 days).
3. ITI placement cells, so graduates arrive with verifiable evidence; NCVET recognition-of-prior-learning alignment.
4. R3: SOPs for CBAM emissions-data capture for steel and aluminium exporters.
5. 2036: a national, portable record of skills proven from real work.

## Responsible AI

- A human confirms every credential; AI verdicts are labelled suggestions.
- The model may answer "can't tell", which routes to human review.
- Pass/fail is computed by fixed, unit-tested code, never by the model.
- Consent recorded before any filming (DPDP Act 2023); no face recognition; videos private with 180-day default retention.
- The credential states it is **employer-attested skill evidence, not an NCVET certificate**.
- Evaluation is published with its method and its failures. All demo data is synthetic and labelled.

## Honest limits of the hackathon prototype

- All seeded organisations, people, clips and results are synthetic. Master and trainee clips are illustrated stand-ins with a text-to-speech voice.
- Without a video-model key, grading uses a narration check (spoken step cues matched to the master's steps), not vision. The Gemini video path is implemented but was not live-tested.
- Not connected to Skill India Digital, DigiLocker or NCVET systems.
