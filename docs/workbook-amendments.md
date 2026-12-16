# Workbook amendments

The single list of changes to the PT Workbook and the PT portal. Every workbook or portal change goes here, in the same session it's found. Don't start a list anywhere else.

## How this list works

**The portal is the source of truth for workbook text until the masters rebuild.** The per-part sources, both combined masters, the PDFs and the .md get rebuilt once, from the portal text, as soon as this list is settled (by January 2027 at the latest). So an amendment goes into the portal first. Don't apply it to the masters on its own: the rebuild overwrites it, and the item would look done while the change no longer exists anywhere. "PT portal and masters" under Where is the eventual scope, not an instruction to do both now.

**Every item carries a Status line with two parts:** Portal (open, built, done, or **Check** when the state is unknown and needs checking against the code before anything is built) and Masters (open, rebuild, rebuilt, or n/a for portal-only builds). After the rebuild, items whose masters line says rebuild are fully done.

**Numbers are permanent.** An item keeps its number for life. Finished items move to Done with their number and date, never renumbered and never deleted, so references from other docs stay valid.

**Open** holds anything with portal work still to do. **Done** holds items finished in the portal, with any rebuild notes on their Status line.

## Masters rebuild (13 Dec 2026)

**Every amended section rebuilt in the masters (Karl asked, "amended only" mode).** Sections an amendment touched take the portal wording in the master's own style; every other section keeps the master's fuller text. Rebuilt: all 20 per-part sources, both combined masters, both full PDFs and both combined `.md`. (The Full Cheat Sheets PDF was missed on 13 Dec and added on 14 Dec.) Each file was uploaded beside its original with "(rebuilt 13 Dec 2026)" in the name: the Drive connector can't overwrite a file it didn't make, so **Karl swaps them in** and then deletes the originals and the Part 7 "(updated 18 Nov 2026)" copies, which the rebuild supersedes. Tooling and method: `tools/workbook-masters/README.md`.

Covered: items 2, 3, 5 to 10, 12 to 19, 21 to 25, 27 to 31, plus the title rename (item 9). Items 1 and 4 needed nothing (the masters were already clean). Item 26 followed on 14 Dec 2026 once its portal build merged: Part 9 (both per-part files), both Full masters, the PDF and both `.md` were rebuilt again as "(rebuilt 14 Dec 2026)", and the 13 Dec versions of those files were moved to the Drive trash.

## Progress notes (17 to 18 Nov 2026)

**Batch 1, Part 7 portal copy: done in the portal, masters still to do.** Branch `claude/tender-gauss-hfm632`, `src/lib/onboarding/parts/part6.ts`, `part7.ts`, `part8.ts`. Activity keys unchanged, so saved answers are kept.
- Items 5, 6, 13, 14, 15, 16, 17 and 18 applied in full.
- Item 14.1 names applied: Isabel and Raj (Part 6), Corey and Frankie (Part 7), Jane (Part 8). No Mel left in the portal.
- Item 1 for Part 7 only: every em dash removed. The Part 7 master already had none, so this was portal drift.
- Item 4 for Part 7 only: the one bare "Fitaz" fixed.
- Item 7.4 terms, partly: "Cold vs warm lead scripts" now defines a cold lead as an unverified lead and drops the "weekly list from Front of House" line. The rest of item 7 is batch 3.
- Item 13: the heading is now "Creating certainty: emotional, logical and self-belief", so it matches the third certainty.
- Item 17: the master also only covers frequency, so "I need to think about it" and "I'll check with my partner" were added rather than renaming the section.
- Item 18: Ezidebit isn't named anywhere else in the workbook, and PTs choose their own payment provider, so the text says "your agreement and payment setup". Add the name back if every PT really does use it.
- Item 15: Taylor's weekly total is $180 (2 x $80 + $20). It sits inside her attributed script, so it passes the figure rule. The general bullet uses "$X", with "including GST, if you charge it".
- Checks passed: `tsc`, `eslint`, `npm run build`.

**Batch 1b, items 7 and 10 in the portal (18 Nov 2026).**
- **Item 7:** "The gym-provided lead process" rewritten around the three lead types (a table: who they are, how they reach you, how to open), the 48-hour rule for every type, the live portal statuses with their meanings, Log contact, the Monday email, and Unreachable versus Not interested. The old spreadsheet, "PT Lead Form", sample table and $21 promotion row are gone. Allocation rules kept as they were. The activity now asks which lead is closest to the 48-hour mark (same key, so saved answers stay). Interim line until item 8 is built: leads PTs find themselves can't be added by them yet.
- **Unverified leads in the portal (Karl, 18 Nov 2026):** they're still worked from the Google spreadsheet today, but the switch to the portal is close, so the copy says they're allocated in the portal, with no interim line.
- **Item 10:** the 2-2-2 section now splits went quiet (2-2-2 runs) from said no (permission question once, within 48 hours; yes starts the 2-2-2, anything else is a STOP). STOP line on the 2-month reconnect only. Social Saturday invite. Named end point: after the 2-month touch with no reply, mark Unreachable. Frankie's example now models the permission question. New activity (same key).
- **Interim, until item 11 is built:** PTs keep a lead on the 2-2-2 at Contacted, tap Log contact after each touch and put the next touch date in the notes. The text says automatic reminders are coming. Points 3, 4 and 5 of item 10 (the automatic close, the End communication button, portal reminders) get written once item 11 exists.
- **Settled (Karl, 18 Nov 2026), option A:** the 2-2-2 is for leads who went quiet, and for leads who said not yet and agreed to a check-in. For went quiet: 2 days, 2 weeks, 2 months. For agreed to a check-in, the permission question is the first touch, then 2 weeks, then 2 months. No 2-day nudge after someone has just said not now, because it reads as not listening. Item 11.1 is superseded on this point: after "Agreed to check-in", the portal schedules the 2-week and 2-month reminders only.

**Per-part masters rebuilt (18 Nov 2026).** All Part 7 changes applied to new copies, uploaded beside the originals for Karl to check and swap in:
- `Part 7 - PT Manager Cheat Sheet (updated 18 Nov 2026).docx` in "02 Source - Manager Cheat Sheets"
- `Part 7 - PT Workbook (updated 18 Nov 2026).docx` in "01 Source - PT Workbook"

Untouched sections keep the master's own wording; changed sections use the new portal wording in the master's style. The document title line ("Fitaz Gym Personal Trainer Onboarding") is left for the whole-workbook rename (item 9). Tooling: `tools/workbook-masters/`. **Combined masters, PDFs and `.md`: deferred (Karl, 18 Nov 2026).** Karl will replace each part's section in both combined masters and regenerate the full PDFs and `.md` once every part of the workbook has been through his amendment pass, not part by part.

**Masters:** superseded by the 13 Dec 2026 rebuild below.

**Social Saturday (Karl, 17 Nov 2026), item 10.8:** the invite example uses Social Saturday, not First Friday. It's a free session for everyone, built to be inclusive, and the member can bring someone along so they feel more comfortable. Applied to the 2-week invite and the 2-2-2 bullet on 17 Nov, ahead of the rest of item 10.

**Statuses settled elsewhere (17 Nov 2026):** the portal funnel is now New, Allocated, Contacted, Comp. Booked, Attended, Converted, Not interested, Unreachable (migration `0018`, meanings in `STATUS_DEFINITIONS`, reference doc `docs/pipeline-stage-definitions.md`). That answers item 7's open detail. Until item 11 adds its own statuses, the Part 7 copy tells PTs to mark a STOP or a "leave it" as **Not interested**, which also keeps them out of the gym's remaining PT emails.

**"Sweep" renamed "Flagged" (Karl, 18 Nov 2026).** "Sweep" was left over from the original build, when it meant the PT Manager typing in new members off GymMaster by hand, which is what unverified now covers. The portal label, the Add lead form, the digest and the Part 7 copy now say Flagged. The database value stays `gymmaster_sweep`. Wherever this list says sweep, read Flagged.

**Third lead source: built 17 Nov 2026 (Karl said yes).** Migration `0020` adds `unverified`. The PT Manager's "Add sweep lead" button is now "Add lead" with a Sweep or Unverified choice. The board filter, badges, CSV and daily digest show all three types, and a "Lead type" control on hand-added leads lets the PT Manager re-sort the existing ones. Item 7's portal fix is done with it: the allocation email now describes sweep leads accurately and only calls unverified leads cold. To go live: apply `0020` first, then merge.

**Found while checking item 7 (decided, see above):** the portal has only two lead sources, `form` (warm) and `gymmaster_sweep`. Every lead the PT Manager adds by hand, whether it's from the GymMaster unverified list or a conversation on the floor, is saved as `gymmaster_sweep` and labelled "Sweep (cold)". So the portal can't tell a sweep lead from an unverified lead yet, and the allocation email saying "this is a cold lead" is right for unverified leads and wrong for sweep leads. Fixing item 7's email wording on its own would mislabel unverified leads. It needs a third lead source (a migration), which fits naturally with item 8's lead-source work.

## Open

Items 20 to 27 came in from the Kinetic Hustl project list on 13 Dec 2026 (PR #85); that project doc now points here.

Nothing open right now.

## Done

### 1. Remove all em dashes (logged 1 Nov 2026, widened 15 Nov 2026)

**Status:** Portal: done 19 Nov 2026 (change list Batch 0), with a build guard. Masters: checked clean; the rebuild keeps them that way.

**DONE 19 Nov 2026** (change list Batch 0). Portal and repo swept clean, with a build guard against regressions. Every per-part source and both combined `.md` masters in Drive were checked and already had none. Details in `docs/PROJECT_STATUS.md`, "Em dash sweep".

**Where:** The whole workbook: PT portal, per-part sources, both combined masters, PDFs and .md.

**What:** Em dashes break the workbook's no-em-dash rule. First spotted in the portal, Part 6:
- 3Ps intro: "Early on it's fine to train a bit of everyone [em dash] that's how you learn who you click with."
- 3Ps labels: "Passion [em dash] who do you genuinely enjoy working with...", same for Problem and Price, and the three activity prompts below them.
- "Building your client avatar": "one person you can picture [em dash] when you write a post or message..."
- "The client journey map": "the spine of the whole workbook" sentence.
- Part 7 "Phone approach: first contact" also has them in places.

**Note:** On 1 Nov the master .md (10 Sept 2026) was clean on the 3Ps page, so some of this is portal drift. On 15 Nov Karl asked for all em dashes to be removed everywhere, so search every version, not just the portal.

**Fix:** Search every version for em dashes and rewrite each sentence with a comma, colon, full stop or brackets, whichever reads best. Don't just swap in a hyphen.

### 2. Avatar is a writing tool, not the whole business (logged 1 Nov 2026)

**Status:** Portal: done 18 Nov 2026 (Part 6 portal pass, item 29). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 6 Finding Clients, "Building your client avatar", intro text. PT portal and masters.

**What:** New PTs may treat the avatar as a box every client has to fit, or stall because no single person reflects everyone they could help. People vary too much in experience and goals for one avatar to describe a whole business.

**Fix:** Add a short line to the intro saying so. Suggested wording:

> "Your avatar won't describe every client you'll work with. People vary too much for that. It's the one person you picture when you write, so your message lands with someone real instead of a faceless crowd."

Adjust to fit the surrounding text.

### 3. Client Journey Tracker: copy link (logged 1 Nov 2026)

**Status:** Portal: superseded 18 Nov 2026, the tracker link now points to My numbers (item 29). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 6 Finding Clients, "Tracking marketing performance", the "Client Journey Tracker" link. PT portal, plus anywhere else the tracker is linked (masters, PDFs).

**What:** The link opens the example sheet directly. PTs should get their own copy instead, so client data stays in their own Drive, in line with the workbook rule that each PT stores their own client data.

**Fix:** Swap the link for a copy link, which prompts each PT to make their own copy:
`https://docs.google.com/spreadsheets/d/1dVY962ijw-_bfkjO5AU6ig0XUrv-7YbGzQxHLa9E7A8/copy`

**Already done (1 Nov 2026):**
- "Before you start: make your own copy" added to the top of the tracker's Guide tab.
- Master sheet sharing set to view-only.

**Leave as is (Karl, 17 Nov 2026):** the "Mel Carter" example row in the tracker's Pipeline tab stays. It's made-up example data, not a real client, and the workbook no longer uses Mel (see item 14), so the two don't connect.

### 4. "Fitaz" always reads "Fitaz Gym" (logged 15 Nov 2026)

**Status:** Portal: done 2 Dec 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Portal DONE 2 Dec 2026.** The last two bare mentions fixed: Part 5 ("the Fitaz Gym waiver's health questions") and Part 9 ("the Fitaz Gym Business Health Tracker"; the Drive file is "Part 9 - Business Health Tracker", so no file name is affected). "FitazFK" in Part 1 is left as is: it is the business's former name, not a short form. **Masters: checked 13 Dec 2026**, no bare "Fitaz" in any master.

**Where:** The whole workbook: PT portal, per-part sources, both combined masters, PDFs and .md.

**What:** Every mention of "Fitaz" on its own should read "Fitaz Gym".

**Fix:** Find and replace "Fitaz" with "Fitaz Gym", then search for "Fitaz Gym Gym" and fix any doubles where "Fitaz Gym" was already written in full. Leave URLs, email addresses and file names alone.

### 5. Cold call example: new cold-lead system (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Phone approach: first contact", the cold call example and its intro. PT portal and masters.

**What:** The gym has a new system for cold leads (unverified leads, see item 7 for terms). A cold lead is now contacted between day 10 and day 17 of their Fitaz Gym journey, after they've received 2 of the 3 emails in the nurture flow. The current cold call example ("You signed up recently and your details came through to me...") doesn't reflect that.

**Fix:**
1. Add context explaining what a cold lead is under the new system: who they are, where they are in their journey (day 10 to 17), and what they've already received (2 of the 3 nurture emails).
2. Rewrite the cold call example to fit. The call can reference the emails naturally, e.g. "You might have seen a couple of emails from us..."
3. Worth borrowing from Karl's own opener (15 Nov 2026): lock the details once they say yes (day, time, where to meet, what to bring, health form, 24-hour cancellation policy), and when handing over to another PT, give a specific follow-up ("I'll get back to you within 48 hours with a couple of times") rather than "we'll take it from there".
4. The "When they say no thanks" part of this section should follow the permission rule in item 10: on a call, ask then and there whether to check in later, and treat "leave it" as a STOP.

**Confirmed (17 Nov 2026).** Source: `docs/emails/` (the three templates and README) and `docs/pt-nurture-flow-briefing-email.md`.
- **Timing:** email 1 on day 1, email 2 on day 10, email 3 on day 30, all off the member's own join date. The complimentary session expires on day 37. A lead contacted on day 10 to 17 has had emails 1 and 2, not email 3.
- **Email 1 (day 1), "Welcome":** the PT consultation and starter session came with their membership, nothing to pay. Explains the form, that the PT Manager matches them to a trainer on purpose, and that the trainer gets in touch within 48 hours. "It is not a sales pitch." Names the five trainers.
- **Email 2 (day 10), "Two weeks in":** most first months fall apart because the plan runs out, not the motivation. The session is the fix and is "still sitting there unclaimed". Says it won't stay open forever.
- **Email 3 (day 30), "Seven days left":** the session closes in seven days. Gives a clean way out, and offers to hold the session for anyone who replies within the week.
- **Sender:** sent by the gym through GymMaster. Signed "Karl, PT Manager, Fitaz Gym". The sign-off will move to whoever the PT Manager is, so the workbook should say "the PT Manager", never "Karl".
- **Complimentary session:** yes, it's the whole point of all three emails. By the time the PT calls, the member has been told twice that the session is already theirs. So the cold call is booking something they already own, not offering something new.
- **Every email invites a reply** that goes to a real person. A reply is a warm signal, not a reason to call cold.

### 6. Text approach: new cold-lead system and an opt-out line (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Text approach: first contact", the cold text example and intro. Check the warm and referral texts too. PT portal and masters.

**What, part 1:** Same as item 5. The cold text example ("You signed up recently so your details came through to me") predates the new cold-lead system, where unverified leads are contacted on day 10 to 17 after receiving 2 of the 3 nurture emails. Rewrite to match, using the same wording approach as the new cold call.

**What, part 2:** Under the Spam Act 2003 (enforced by the ACMA, not the Australian Consumer Law), a text that promotes a service is a commercial electronic message, even if the offer is free and even if it's a single text to one person. Every commercial message needs:
- consent (express, or inferred from an existing relationship, such as a gym membership). Covered: the gym already markets to members by email, so marketing consent is captured at sign-up.
- clear identification of the sender (name and Fitaz Gym),
- a functional unsubscribe option. "Reply STOP to opt out" is the standard for SMS. Opt-outs must be honoured within 5 working days, and the option must keep working for at least 30 days after sending.

**Decision (Karl, 15 Nov 2026):** Include "Reply STOP to opt out" in every first-contact text only, not in every reply in an ongoing conversation with a prospect. No lawyer review needed for this one.

**Fix:**
1. Add "Reply STOP to opt out" to the end of the cold, warm and referral first-contact text examples.
2. Add a short note to the section explaining why: these texts promote a service, so the Spam Act applies. Include the line in every first-contact text, and honour and record any opt-out in the PT portal.

### 7. "The gym-provided lead process" is out of date (logged 15 Nov 2026, updated same day)

**Status:** Portal: done 18 Nov 2026 (Batch 1b), allocation email wording fixed with the third lead source (migration `0020`). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "The gym-provided lead process": the intro, the bullet list, the allocation-tab sample table, and the activity "Where will you keep your own simple list of who you've contacted and where each one's at?". PT portal and masters.

**What:** The section describes the old process: a weekly new-member report dropped into a lead spreadsheet (the "PT Lead Form"), the Manager emailing the team when leads are up, and PTs updating a Status column in the sheet. That old process is now the **unverified lead process**. The gym now has three kinds of lead:
- **Warm leads (form):** people who have enquired about personal training themselves, whether asking for a specific trainer or PT in general. These come through the PT portal and are allocated to a PT there.
- **Sweep leads:** leads the PT Manager adds to the portal by hand, from a conversation on the floor, an email from Danny, a heads-up from the front of house team and so on. These are not cold: someone has shown interest or been flagged for a reason.
- **Unverified leads:** new members who haven't asked about PT. They go through the nurture flow and are contacted on day 10 to 17, after 2 of the 3 nurture emails (see items 5 and 6). These are the ones the cold call and cold text examples are for.

The activity question no longer fits either. Each PT's own list already lives in their individual view of the PT portal, so there's nothing for them to set up.

**Fix:**
1. Rewrite the section around the three kinds of lead: what each one is, where it comes from, how it reaches the PT, and when to make contact.
2. Replace the spreadsheet references, the "PT Lead Form" name and the sample allocation table with how leads, statuses and allocation work in the portal. Keep the allocation rules (workload not seniority, member's trainer request first, then best fit, then the Manager's call) if they still apply.
3. Replace or remove the activity. A possible replacement: "Open your PT portal and check your current leads. Which one is closest to the 48-hour mark, and what's your next step with them?"
4. Use the terms consistently everywhere: warm, sweep and unverified. "Cold" should only ever mean unverified leads, and items 5 and 6 should match.

**Portal fix, same item:** The automated lead emails currently describe sweep leads as cold. The allocation email reads "Found on the GymMaster sweep, so this is a cold lead. They haven't opted in yet". Update that wording so sweep leads are described accurately, e.g. "Added by the PT Manager after a conversation or referral".

**Details to confirm before writing:** the portal's current status names (check the app).

**Karl's answer on the 48-hour rule (17 Nov 2026):** the 48-hour rule covers unverified leads only, and only for responding to a no ("no thanks", "not for me at the moment"). The PT has 48 hours to send the permission question. A STOP is never permission to reply later: it ends the communication straight away.

**Settled (Karl, 17 Nov 2026):** keep it simple, 48 hours everywhere. First contact is 48 hours for every lead type (warm, sweep and unverified), matching the promise in email 1. The 48-hour window to send the permission question after a no also applies to every lead type. In practice it will almost always be an unverified lead, because warm and sweep leads have already asked for PT, but the rule is the same either way.

### 8. PT portal build: PTs can't add their own leads (logged 15 Nov 2026, updated same day)

**Status:** Portal: built 18 Nov 2026, migration `0021` applied and live. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** The PT portal app itself (pt-management), not the workbook text.

**What:** PTs can only see leads allocated to them. They can't add leads they've found themselves (floor conversations, referrals, social), so those sit outside the portal and the workbook's tracking advice doesn't fully hold.

**Fix:** Build a way for PTs to add their own leads in the portal, with a lead source so they're tracked alongside gym-provided leads. Lead source options:
- Gym floor
- Referral
- Social media
- Unverified lead list (a PT picking up someone from the unverified list themselves)
- Other

**Design agreed (Karl, 18 Nov 2026), build after PR #49 merges:**
- "Add my own lead" button on each PT's board. Name and phone required, email and goals optional, plus "Where did you find them?" (Gym floor, Referral, Social media, Unverified lead list, Other with a short text box).
- The lead is allocated straight to that PT as Allocated, with the usual 48-hour clock. No allocation email.
- A fourth lead type, **Own lead**, for every option except "Unverified lead list", which saves as Unverified. Keeps gym-provided and PT-generated leads apart in the numbers.
- The PT Manager sees every PT-added lead, can reassign it, and gets a line in the daily digest ("New own leads: Julie added 2"), not an email per lead.
- Duplicates: if the phone number is already in the portal, block the add with "This member's already in the portal. Check with the PT Manager." This doesn't reveal which trainer has them.

Once built, update item 7's rewrite and the Part 6 "Tracking marketing performance" section to point PTs to the portal for their own leads too.

**Built 18 Nov 2026 (branch `claude/tender-gauss-hfm632`, migration `0021_own_leads.sql`, not yet applied).** As designed above. The Part 7 lead process section and the Part 6 "Tracking marketing performance" section now point PTs to Add my own lead. Tested on a throwaway database: own and unverified-list saves, the 48-hour clock, duplicates blocked (including a +61 number and a lead who had opted out), "Other" needs a description, staff and anon refused.

### 9. Rename "PT Onboarding" to "PT Workbook" (logged 15 Nov 2026, updated same day)

**Status:** Portal: done 2 Dec 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Portal DONE 2 Dec 2026** for everything visible: nav, workbook header and overview were renamed 18 Nov; the last label (the parts menu's screen-reader label, "Onboarding parts") now reads "Workbook parts". Browser tab titles are each part's own title, so nothing to rename there. Link paths stay `/onboarding/` (no redirect built, which the decision below allows). **Masters: the document title line now reads "Fitaz Gym Personal Trainer Workbook"** in every part (rebuilt 13 Dec 2026). The journey step called Onboarding keeps its name.

**Where:** Every visible title and label: PT portal headings, buttons, navigation and page titles, plus the titles inside the workbook documents. PT portal and masters.

**What:** "PT Onboarding" suggests something new starters do once. The workbook is used by the whole PT team in the fortnightly development sessions, reviewed every July, and Parts 6 to 10 are about building a business. "PT Workbook" is more accurate, and matches the existing master names ("PT Workbook" for trainers, "PT Manager Cheat Sheets" for the manager version).

**Decision (Karl, 15 Nov 2026):** The titles are the priority. Link paths (e.g. `/onboarding/6` to `/workbook/6`) can change too, but only if the old paths keep working by redirecting to the new ones, so no existing link breaks. If a clean redirect isn't possible, leave the paths as they are.

**Fix:**
1. Replace "PT Onboarding" with "PT Workbook" in every heading, button, menu item and page title in the portal, including the top-left header.
2. Update the title wording in the per-part sources, both combined masters and the regenerated PDFs and .md.
3. Where it helps, add a short subtitle, e.g. "PT Workbook: building your business at Fitaz Gym". Optional, use judgement on where it fits.
4. Link paths: change `/onboarding/` to `/workbook/` only with a permanent redirect from every old path to its new one, then test a few old links (including any in emails and calendar invites) to confirm they still land on the right page. Otherwise leave them alone.
5. Leave file names alone.

**Started 18 Nov 2026 (Karl asked, during the item 12 check):** the dashboard nav item "PT onboarding" now reads "PT Workbook", and so does the title in the workbook's own header. The workbook overview now reads "Fitaz Gym · Personal Trainer Workbook" with the heading "The PT Workbook, at a glance" (manager view) or "Your PT Workbook" (trainer view, was "Your 12-week onboarding journey"). Everything else in this item (page titles, buttons, the masters, link paths and redirects) is still to do in the whole-workbook pass.

### 10. The 2-2-2 rule: portal tracking, permission and opt-outs (logged 15 Nov 2026, updated same day)

**Status:** Portal: done 18 Nov 2026 (Batch 1b, then updated once item 11 was built). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "The 2-2-2 rule for leads who don't convert": the intro, the three touches, the example messages, and the activity "Where will you track your 2-2-2 follow-ups so none slip through?". PT portal and masters.

**What:** The section predates the portal and the Spam Act changes in item 6:
- It tells PTs to note each touch "with the date of your next touch", as if they're tracking it themselves. Follow-ups now live in the PT portal, with automated reminders once item 11 is built.
- It treats a polite no the same as going quiet, and says the sequence "works the same whether they ghosted you or gave you a polite no". That no longer applies.
- The example texts have no opt-out, and the section doesn't say what happens if someone opts out.
- The activity question no longer fits, for the same reason as item 7.

**Decisions (Karl, 15 Nov 2026):**
- **A no is treated the same as a STOP.** No follow-ups after a no unless the lead has agreed to them.
- **Ask permission to clarify the no.** When a lead says no, the PT replies once, in the same conversation: "Totally fine. Mind if I check in down the track, or would you rather I leave it there?"
  - If they say yes to a check-in, the 2-2-2 sequence starts, and every touch is one they agreed to.
  - If they say "leave it", or don't answer the permission question, treat it as a STOP: record it, end the sequence, no further contact about PT.
  - Ask once. The permission question is part of the "no" conversation, never a separate follow-up later.
- **48-hour limit on responding to a no (all lead types, settled 17 Nov 2026; almost always unverified in practice).** The PT has 48 hours from receiving a no to send the permission question. After that, asking would count as pestering, so the window closes and the lead is treated as a STOP. This applies to nos only, not to any other step in the process. 48 hours is the outer limit, not the target: if the no comes on the phone or face to face, ask then and there.
- **Missed windows go to the PT Manager.** If the 48-hour window closes, the PT Manager is notified automatically and follows it up with the PT. The PT Manager can reopen the lead if the close was an accident or the PT simply didn't update the portal in time.
- **Leads who go quiet** (no reply at all to first contact) still get the 2-2-2 sequence, since they haven't said no.
- **Name the end point.** After the 2-month touch with no reply, the lead closes. Say so, so PTs know when to stop.
- **Use a real event in the invite example.** Swap the "free community session Saturday morning" for something Fitaz Gym actually runs, such as the First Friday workout, so PTs can use the example as is.

**Fix:**
1. Rewrite the intro to split the two cases: went quiet (2-2-2 runs) and said no (ask permission once, within 48 hours; yes starts 2-2-2, anything else is a STOP).
2. Replace the 2-day "if they said not right now" line with the permission question.
3. Explain the 48-hour limit on responding to a no: the portal closes the lead automatically if it's missed, and the PT Manager is notified and will follow up. If the PT actually did respond in time but didn't update the portal, they should tell the PT Manager, who can reopen it.
4. Explain the "End communication" button: use it when the prospect has ended the conversation (e.g. "leave it there") to record that the PT has acknowledged it.
5. Replace the self-tracking advice with how follow-ups work in the portal: set the lead's status, and the portal reminds you when each touch is due.
6. Opt-outs: a STOP, a "leave it", no answer to the permission question, or a missed 48-hour window on a no ends everything straight away, is recorded in the portal, and the lead is never contacted again about PT (unless the PT Manager reopens a missed-window close). Say this plainly.
7. STOP line: follow item 6's rule (first-contact texts only). The 2-month reconnect usually lands after weeks of silence, so treat it as a fresh first contact and include "Reply STOP to opt out" on it. The 2-day and 2-week touches continue an existing conversation and don't need it.
8. Update the invite example to a real Fitaz Gym event.
9. Add the end point: after the 2-month touch with no reply, the lead closes.
10. Replace the activity. A possible replacement: "Pick one lead in your portal who went quiet. Which 2-2-2 touch are they due for, and what will you send?"

### 11. PT portal build: automated 2-2-2 follow-up reminders (logged 15 Nov 2026, updated same day)

**Status:** Portal: built 18 Nov 2026, migration `0022` applied and live. Masters: n/a (portal build).

**Where:** The PT portal app itself (pt-management), not the workbook text.

**What:** PTs currently have to remember their own 2-2-2 follow-ups. Karl wants the portal to remind them automatically, in line with the 2-2-2 rule, the permission decision and the 48-hour limit on nos in item 10.

**Fix:**
1. The sequence starts when either:
   - the lead hasn't replied to first contact (went quiet), or
   - the lead said no, then said yes to a later check-in (status such as "Agreed to check-in").
   It schedules three reminders for the allocated PT: 2 days, 2 weeks and 2 months.
2. Show due follow-ups in the PT's portal view, and add a "Follow-ups due today" line to the daily leads digest email.
3. Add a status for a no that's been clarified as final (e.g. "Declined", treated as an opt-out), so no sequence is ever started for them.
4. **48-hour clock on nos (nos only):** when a PT marks a lead as "Said no", the portal starts a 48-hour clock. Show it in the PT's view and the daily digest (e.g. "Respond to a no: 20 hours left"). If the PT hasn't logged the permission question within 48 hours, the portal closes the lead automatically with a status such as "Ended: no response to a no within 48 hours", treated exactly like a STOP.
5. **Manual "End communication" button (PT):** for when the prospect has ended the conversation and the PT is recording that they've acknowledged it (e.g. the lead said "leave it there"). It records an ended status with the date. Once the 48-hour timer has already closed a lead, the button is unavailable for that lead: the timer's close stands.
6. **PT Manager notification:** when the 48-hour timer closes a lead, the portal automatically emails the PT Manager with the lead's name, the allocated PT, when the no was logged and when the window closed, so the PT Manager can follow it up with the PT. Also list these closes in the PT Manager's daily digest.
7. **PT Manager override:** the PT Manager can reopen a lead that the 48-hour timer closed, for when it was an accident or the PT responded in time but didn't update the portal. Reopening requires a short reason, and the portal logs who reopened it and when. The override applies to timer closes only. It can't reopen a lead that opted out themselves (STOP, "leave it", or a declined permission question).
8. The sequence stops automatically when:
   - the lead replies STOP, says no without agreeing to a check-in, doesn't answer the permission question, or the 48-hour window on a no is missed (opt-out or ended status, recorded with the date, never re-entered into a sequence unless the PT Manager reopens a timer close),
   - the lead books a complimentary session or converts,
   - the 2-month touch is done with no response (lead closes).
9. Once built, update item 10's rewrite to describe the reminders, the 48-hour clock, the PT Manager notification and override as they actually work.

**Built 18 Nov 2026 (migration `0022_follow_ups.sql`), to the approved spec `docs/spec-item-11-follow-ups.md`.** Two new statuses (Said no, Agreed to check-in) plus a recorded close reason instead of "Declined" and "Ended" statuses; option A timing; 7 days to answer a permission question asked by text; Unreachable 7 days after the 2-month reconnect; the PT Manager picks where a reopened lead goes; a daily trainer email only on days something's due. Item 10's interim "coming soon" lines in Part 7 are replaced with how it actually works (phone section, text section STOP line, lead process status table, 2-2-2 section, closing section).

**Change after Karl's test (18 Nov 2026):** every close as Not interested (the status dropdown, End communication, "They said leave it there") now opens a confirmation pop-up that explains what happens (follow-ups and gym PT emails stop, nobody contacts them about PT again, only the PT Manager can undo it) and asks why. On confirm, a dated note goes on the lead: "Communication ended [date]: [reason]. Contact the PT Manager if this is a mistake." The panel stays open on the closed lead in every case.

### 12. Part 7: one page showing how leads flow through the portal (logged 15 Nov 2026)

**Status:** Portal: built 18 Nov 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, a new short page at the start of the part. PT portal and masters.

**What:** Several Part 7 sections each describe parts of the lead process, and the process keeps changing as it moves into the portal (items 5, 6, 7, 10 and 11 all come from the same shift). Each change means updating several sections.

**Decision (Karl, 15 Nov 2026):** Go ahead.

**Fix:** Add one short page at the start of Part 7 showing how a lead moves through the system: the three lead types (warm, sweep, unverified), first contact and the 48-hour rule, the permission question on a no (and its 48-hour limit), the 2-2-2 follow-ups, opt-outs, and booking or conversion, all as they work in the portal. Then have each later section point to that page instead of re-describing the process, so the next system change means updating one page.

**Built 18 Nov 2026.** New first section in Part 7, "How a lead moves through the portal": the four lead types (warm, flagged, unverified, own), first contact within 48 hours, the three paths (book, go quiet and the 2-2-2, say no and the permission question with its 48-hour window), opt-outs, and reminders. "The gym-provided lead process" and the 2-2-2 section's portal paragraph now point to it instead of re-describing the flow. No activity, so no new activity key.

### 13. "Creating certainty: emotional and logical" needs a rewrite (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Creating certainty: emotional and logical": the intro, the comparison table and the activity. PT portal and masters.

**What:** Karl flagged the section as not quite right, starting with "why" questions, which can come across as judgemental. A full check found five issues:
1. **"Why" and blame-shaped questions.** "Why does this goal matter to you now?" asks people to justify themselves. "What's stopped you before?" puts the person at the centre of past failures.
2. **"Name what's at stake."** Drifts into fear and pressure, which is avoidance framing and clashes with the workbook's no-pressure approach to consults.
3. **A missing certainty.** The intro says people need certainty about you, the plan and their own ability to stick with it, but the table only covers the first two. Belief in their own ability is the one that matters most for clients who've tried everything before.
4. **"Show results" has no guardrail.** Client stories are useful (with permission), but the section should make clear they show what's possible, not a promised outcome.
5. **"People decide on feeling and justify with reason."** Reads like a technique for working on people. Soften it.

**Fix:**
1. Swap "why" questions for "what" questions, and take blame out of the wording. Suggested:
   - "What's made now the time?"
   - "What's got in the way of it sticking before?"
   - "If this goes well, what's different in six months?"
2. Replace "name what's at stake" with "reflect back what matters to them".
3. Add a third column (or row) for self-belief: the belief is "I can actually do this", built through small early wins and a plan sized to their real week. Possible questions: "What's one thing you've stuck with before, in any part of life?" and "What would make this feel doable in a normal week?"
4. Add a line to the logical column: share client stories, with permission, as examples of what's possible, never as a promise of results.
5. Reword the feeling-and-reason line, e.g. "People need it to feel right and make sense. Hit only the logic and..." (keep the rest of that paragraph).
6. Update the activity to include the third certainty, e.g. "Think of a goal a client of yours might have. What's one emotional, one logical and one self-belief certainty you'd want to build for them?"
7. While rewriting, check the rest of Part 7 for other "why" questions and blame-shaped wording.

### 14. "The sales chat: 5-step framework" fixes (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1), names per 14.1. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "The sales chat: 5-step framework": the intro and the Taylor and Mel worked example across all five steps. PT portal and masters. Keep the Engage, Frame, Summarise, Plan, Recommend structure.

**Fix:**
1. **Two different Mels: checked 17 Nov 2026, there is only one.** The "Mel, 41, government project manager" isn't in the portal, the Part 6 master (7 Sept 2026) or anywhere in Drive. Every Mel is the same person: Mel (Carter), 34, ICU nurse on a rotating roster, Woolloongabba, partner and a four-year-old. She appears in:
   - **Part 6:** Taylor's avatar (Building your client avatar) and the referral message (Referrals and testimonials).
   - **Part 7:** the cold call (Phone approach), the 2-2-2 follow-up example, the sales chat worked example, and the frequency hesitation (Handling hesitations).
   - **Part 8:** consult to booked sessions, the weekly check-in text, night-shift support, the quarterly check-in, the referral ask, graduating to solo training, and the reconnect message.
   - **Client Journey Tracker:** "Mel Carter", Referral, Loyal Client.

   The real problems are different:
   - **Avatar and client are the same person.** Part 6 makes Mel the imaginary avatar, then she's a real client. That undercuts item 2 (the avatar is a writing tool, not a real client).
   - **Her story contradicts itself.** Part 7 has Taylor cold-calling her as a new member. The tracker has her as a Referral. And the Part 6 referral message thanks her as a client before Part 7 has signed her.

   **Karl's decision (17 Nov 2026):** Mel Carter in the tracker is a coincidence. There's no single client running through the workbook, so each example gets its own name. Taylor (the PT) stays.

   **Names needed: five.** Part 7 can't share one name across its examples, because the phone section has Mel booking on the spot and the 2-2-2 section has the same Mel not booking.

   | # | Where | Role | Notes |
   |---|-------|------|-------|
   | A | Part 6, Building your client avatar | Taylor's avatar (imaginary) | "follows a couple of nurse-mum accounts" is the only line that needs a woman. Reword it if the name changes gender |
   | B | Part 6, Referrals and testimonials | A happy client of Taylor's | One message only |
   | C | Part 7, Phone approach + Sales chat + Handling hesitations | Prospect who books and signs | One continuous story. The sales chat intro links back to the cold call, and the hesitation follows the chat |
   | D | Part 7, The 2-2-2 rule | Prospect who didn't book at first | Has to be a different person from C |
   | E | Part 8, all seven examples | Long-term client | One lifecycle: onboarding, check-ins, quarterly review, referral, graduating, reconnecting. Could keep "Mel" here, which matches the tracker's Mel Carter and means the fewest edits |

   **Gender:** none of the five roles needs a particular gender. Every example uses she/her, so changing gender means changing pronouns too. Avoid the real team's names (Dylan, Julie, Shahd, Karl, Michael) and the tracker's example names.

   **Recommendation:** use clearly gendered names, a mix of men and women, each starting with a different letter. Taylor is already a gender-neutral name, so five more neutral names (Jordan, Alex, Sam...) will blur who's the trainer and who's the client. A mix also shows PTs that the workbook isn't only about selling to women.

   **Names chosen (Karl, 17 Nov 2026):**

   | # | Role | Name | Edits needed |
   |---|------|------|--------------|
   | A | Part 6 avatar | **Isabel**, 34, ICU nurse | Name only (she/her and "nurse-mum" still fit) |
   | B | Part 6 referral message | **Raj** | Name only (no pronouns in the message) |
   | C | Part 7 phone approach, sales chat, handling hesitations | **Corey**, ICU nurse | Name, plus she/her to he/him through all three sections |
   | D | Part 7 2-2-2 rule | **Frankie** | Name only (keep she/her) |
   | E | Part 8, all seven examples | **Jane** | Name only (keep she/her) |

   No "Mel" is left anywhere in the workbook (portal, per-part sources, masters, PDFs and .md). Hannah was ruled out because a former PT at the gym has that name. Mel was dropped so no example looks like it's based on a real person.

2. **"Cold-called" no longer fits.** The intro says Taylor "cold-called" Mel. Update to the new terms (item 7): an unverified lead, or warm, depending on how she came in.
3. **Engage praises pushing through.** "You pushed through that last set when it got hard. That tells me you're serious about this" rewards grit and effort, which is the push-harder message the workbook avoids. Praise what they learned or noticed instead, e.g. "You picked up the hinge really fast."
4. **Summarise strays out of scope.** "I noticed a bit of instability through your mid-back on the carries, which could be feeding that soreness" links a movement pattern to the cause of pain, which is a diagnosis. Reword to what a PT can say, e.g. "That's something we can strengthen", plus a nudge to see their physio or GP if the soreness hangs around.
5. **Plan promises an outcome.** "Your goal is doable inside 12 weeks" and "the stuff that protects your back on shift" are promises. Match the sales mindset principle (you sell the coaching, not a guaranteed result), e.g. "Twelve weeks is a realistic block to make real progress."
6. **Recommend is missing three things:**
   - the commitment, said out loud (e.g. "starting with a 12-week block"),
   - the weekly total as one number (two sessions plus the app per week), so they don't have to do the maths while deciding,
   - a specific booking ask (e.g. "Want to start Monday?") instead of only "How does that sound?"

### 15. "Explaining pricing with confidence" fixes (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Explaining pricing with confidence": Taylor's example line and the bullet list. PT portal and masters. (The em dash in "flinch [em dash] don't" is covered by item 1.)

**Fix:**
1. **"Lead with value, not cost. They're investing in the outcome, not buying a slot."** "Investing in the outcome" implies a promised result, which contradicts the sales mindset principle that you sell the coaching, not a guaranteed outcome. Reword, e.g. "They're investing in support, not buying a slot."
2. **Add a "Give the weekly total" bullet.** After the session rate and app fee, say the weekly total for the arrangement they're considering as one number (e.g. "Twice a week, that's $X a week all up, including GST"), so they're not doing maths while deciding. Then pause.
3. **Swap Taylor's ending.** "So you're never paying for nothing and never left without a plan" sounds defensive. Use Karl's version, which lands on progress: "...so you keep making progress towards your goals." Add Taylor's weekly total after it, to model point 2.

### 16. "Body language in the sales chat": add voice and drop mirroring (logged 15 Nov 2026, updated same day)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Body language in the sales chat": the heading, intro and activity. PT portal and masters. (The em dash in "None of this is manipulation [em dash] it's..." is covered by item 1.)

**What:** Voice carries as much as posture in a money conversation. Pace and tone are often the first things to change when a PT reaches the price (speeding up, or the voice lifting so the number sounds like a question), and clients pick up on it even when eye contact and the pause are fine. The section currently covers body language only. It also tells PTs to mirror deliberately, which then needs a defensive "none of this is manipulation" line.

**Fix:**
1. Rename the section "Body language and voice in the sales chat".
2. Add voice to the intro: keep your pace and tone the same when you say the price as for the rest of the conversation.
3. Add the link between the two: when the voice speeds up, the body usually goes first (shallower breath, shoulders lifting, a small lean back). A grounded posture (feet flat, shoulders down, a slow breath out before the number) keeps pace and tone steady.
4. Suggest a simple practice: record yourself saying your pricing line and listen for any change at the number.
5. Widen the activity to match, e.g. "Which body language or voice habit do you most need to work on in a money conversation?"
6. **Drop "mirror them subtly" and the "None of this is manipulation" sentence.** Mirroring happens naturally when you're genuinely engaged, so there's no need to instruct it. Replace with something like: "The aim is to stay relaxed and present, so what you say comes across clearly."
7. **Qualify "smile".** A smile at the moment of the price can read as nervous or apologetic. Say: warm through the conversation, neutral and steady at the number.

### 17. "Handling hesitations" fixes (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026 (Batch 1). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Handling hesitations": the heading and intro. PT portal and masters. (The em dash in "not a rule [em dash] consistency beats..." is covered by item 1.)

**Fix:**
1. **It only covers one hesitation.** The heading promises hesitations, plural, but the section only handles frequency ("Do I really need two sessions a week?"). "I need to think about it" and "I'll check with my partner" are just as common. If those aren't covered elsewhere in Part 7, add a line or two on each. Otherwise rename the section "Handling the frequency question".
2. **Say what to do when they still choose once a week.** "Twice a week is your recommended default, not a rule" is right, but add the next step: accept it, start there, and review it at the first check-in, so PTs don't keep pushing.
3. **Soften the opening claim.** "The most common hesitation isn't price, it's frequency" is stated as fact. Reword, e.g. "Often the hesitation isn't price, it's frequency."

### 18. "Closing the conversation and post-chat reflection" fixes (logged 15 Nov 2026)

**Status:** Portal: done 17 Nov 2026; reflection form built 18 Nov 2026 (migration `0023`, applied). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, "Closing the conversation and post-chat reflection": the intro and the activity. PT portal and masters.

**Fix:**
1. **"When they don't sign... drop them onto your 2-2-2 follow-up"** conflicts with the new rules in item 10. Split it into two cases:
   - **A clear no:** thank them, ask the permission question once ("Mind if I check in down the track, or would you rather I leave it there?"), and only start the 2-2-2 if they say yes. Otherwise it's a STOP.
   - **Undecided ("I need to think about it"):** agree a specific time to reconnect before they leave, e.g. "Can I text you Thursday to see where you've landed?", and log it in the portal.
2. **"When they say yes"** should match the rest of the workbook: confirm the day and time, send the agreement and the payment setup (Ezidebit) after the yes, send the health form if it isn't already done, and say exactly what happens next.
3. **Add the third certainty to the reflection.** "Which certainty was missing (emotional or logical)" should include self-belief, to match item 13.
4. **Gentler reflection wording.** "Where did I lose them (if I did)" can become "Where did it stall, if it did?", which keeps the reflection about the conversation rather than self-blame.
5. **The activity can't be done on the day.** "Run your Post-Chat Reflection after your next sales chat" relies on a chat happening soon, which isn't true for every PT working through the workbook. Options:
   - Change it to something doable now, e.g. "Think back to your most recent sales chat. Run the four reflection questions and note your headline takeaway."
   - Or keep it as a standing habit and move it into the portal (see the portal idea below), so reflections are captured after every chat rather than once in the workbook.

**Decision (Karl, 17 Nov 2026): approved as recommended.** Do the workbook fix now, and park the portal form.
- **Activity:** use the first option, "Think back to your most recent sales chat...". Every PT can do it today, and a PT who hasn't had a sales chat yet can run it on their consult or trial session.
- **Make the reflection a standing habit in the text**, not a once-off activity: "Run these four questions after every sales chat. It takes two minutes."
- **Portal form: later, and small.** Build it only after items 8 and 11, because those change how leads and statuses work and the form would hang off them. When it's built, make it optional and three taps, not four essays: which certainty was missing (emotional, logical, self-belief), where it stalled (a picklist), and one line on what to do differently. A compulsory form after every chat gets filled with "all good" by week three. A short one gives the PT Manager real patterns to coach on in the fortnightly sessions.

**Built 18 Nov 2026 (Karl asked, with voice): migration `0023_post_chat_reflections.sql`.** An optional prompt at the top of the lead panel as soon as a lead moves on from Attended: three quick picks plus "what would you do differently", typed or dictated with the keyboard microphone (a browser Speak button was tried and dropped as too inaccurate; text only, no audio stored). Skip stops it asking again. Saved on the lead; the trainer sees their own, the PT Manager sees all, plus per-trainer patterns on `/admin/metrics`. Part 7's closing section and the masters' Post-Chat Reflection page now point to it; the printable sheet stays for anyone who prefers paper.

### 19. Visual pricing option, contributed by Dylan Heycox (logged 16 Nov 2026, written 2 Dec 2026)

**Status:** Portal: done 2 Dec 2026 (PR #69). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** Part 7 Making Sales, a new section straight after "Explaining pricing with confidence". PT portal (`part7.ts`) and masters.

**What:** In development session 6 (16 Nov), Dylan walked the team through presenting pricing as a short slide deck rather than a number said out loud. He approved the structure and his own slides going into the workbook on 24 Nov, credited as "Dylan Heycox, INTNT Performance". Template: Canva design `DAHbtJbCaSg`, "Visual Pricing Template", in the Fitaz Gym account.

**Portal: shipped 2 Dec 2026** (PR #69, merged): the sequence, the reasoning, the credit line, the example-not-policy framing, a new activity (`visual-pricing-problems`), and a manager note on sharing. Template figures framed as Taylor's example split, per the figure rule.

**Template link (Karl, 2 Dec 2026):** view-only, `https://canva.link/0yvcb61fuys728i` (anyone with the link can view). The template is a guide for PTs to look at, not a file to copy and edit, so the section tells them to build their own version. Never swap in an edit link. Canva template reworded to match on 2 Dec 2026: page 1 read-me is now view-and-build-your-own, the credit reads "Dylan Heycox, INTNT Performance", and page 9 says "Think hard before discounting" rather than "Never discount the rate".

**Masters:** rebuilt 13 Dec 2026 with everything else. Full text for the masters is in the Claude project doc `claude/part7-visual-pricing-item-19.md`.

**Change log line, once shipped:** "November 2026. Added the visual pricing option to Part 7, contributed by Dylan Heycox."

### 20. PT portal build: top menu unusable on phones in portrait (logged 21 Nov 2026)

**Status:** Portal: done 13 Dec 2026, Karl tested it on his phone in portrait on the live site and the menu works. Masters: n/a (portal build).

**Built.** `src/app/admin/(dashboard)/components/DashboardNav.tsx` now moves the links, name and sign out behind a menu button on narrow screens. **Tested:** Karl checked it on his phone in portrait, 13 Dec 2026.

**What it was:** on a phone held upright, the top bar didn't fit. The logo took most of the width, so "Account" showed as "ccou" beside the "TRAINER" badge and "Sign out", and Karl had to turn his phone sideways to use the menu.

### 21. Part 8, "Communicate regularly": swap the push-harder line in the check-in example (logged 21 Nov 2026)

**Status:** Portal: done 13 Dec 2026, after checking the Part 8 master (it has the same "hit harder" line, "one useful tip" formula and no win-back opt-out, so items 21 to 23 were real faults, not condensation). The Jane example now ends "Anything you'd like to change up next week?" No other push-harder wording in Part 8's trainer text (the remaining "push" hits are push-ups, acquisition pushes and a manager note). Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part8.ts`, the Jane check-in example (currently line 40). PT portal and masters.

**What:** the example ends with "Anything you want to hit harder next week?" That's push-harder framing, which clashes with the workbook's focus on making healthy behaviours easier to sustain, and PTs will copy the example word for word.

**Fix:** replace the last line with an open question that invites input without implying more effort, e.g. "Anything you'd like to change up next week?" Check the rest of Part 8 for similar "harder" or "push" wording while in there.

### 22. Part 8, "Communicate regularly": the client's own idea, plus a check-in menu (logged 21 Nov 2026)

**Status:** Portal: done 13 Dec 2026, applied with item 21. Formula changed to "plays back their thing", where their thing comes from and the check-in menu added, activity prompt reworded (key `weekly-checkin-draft` kept). "A recurring reminder in Trainerize" became "in your coaching app", because PTs choose their own tools. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part8.ts`, "Communicate regularly": the formula line, the space under the Jane example, and the activity. PT portal and masters. Do this alongside item 21. If the activity prompt changes, keep its key.

**What:** the formula says a good check-in "celebrates a win, gives one useful tip, and opens the door". "One useful tip" is the PT's idea, handed to the client as homework. A plan the client came up with themselves is far more likely to stick. New PTs also have nothing to draw on beyond the one example, so check-ins become "How's your week going?" or get skipped.

**Fix:**
1. **Change the formula** to: celebrate a win, play back their thing, open the door. "Their thing" is an idea or plan the client came up with in session, or something personal they mentioned.
2. **Say where "their thing" comes from:** near the end of a session, ask something like "What's one thing that would make [their tricky habit] easier this week?" and let them answer. If they're stuck, offer two options and let them choose. The check-in then plays it back, e.g. "Keen to hear how the shoes-by-the-door idea goes for Sunday's walk."
3. **Add the check-in menu** under the Jane example. Pick one or two from each line, not all of them, so it never reads like a form:
   - **A win you noticed:** a technique improvement, consistency, something they did outside sessions, or how they handled a tough week.
   - **Their thing:** play back their idea or plan from the session, or follow up on something personal they mentioned (a work deadline, a kid's footy final).
   - **An open door:** "Anything I should know before Tuesday?", "How's the body feeling?", "What's coming up this week that might get in the way?" or "Anything you'd like to change up?"
4. **Two practical notes:** keep it to three or four lines, and send it on the same day each week so clients come to expect it (a recurring reminder in Trainerize helps).
5. **Activity wording:** "Draft a check-in for one of your current clients using the menu."

### 23. Part 8, "Win-back: re-engaging lapsed clients": add an opt-out to the Jane example (logged 22 Nov 2026)

**Status:** Portal: done 13 Dec 2026. Soft opt-out added to the Jane example, plus the note on honouring opt-outs and opening with a personal detail. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part8.ts`, the win-back example to Jane (currently line 160) and the section intro. PT portal and masters.

**What:** the example offers a free catch-up ("the first catch-up's on me"), which promotes a service, so it's a commercial message under the Spam Act 2003 and needs a way to opt out. A win-back months later is effectively a fresh first contact, the same as the 2-month reconnect in item 10. The example has no opt-out, and the section doesn't mention one.

**Fix:**
1. Add a soft opt-out to the end of the example, e.g. "And if you'd rather I didn't check in, just let me know. No hard feelings at all." In a personal message to a former client this reads warmer than "Reply STOP to opt out" while still giving a clear way out.
2. Add a short note: a win-back offer promotes your service, so include a way to opt out, and honour any opt-out straight away. Never contact that person again about training unless they reach out first.
3. Optional: suggest opening with a specific personal detail so the message doesn't read like a mass text.

### 24. Part 9, "The four types of work": define power hours, time-block and set-outcome (logged 12 Dec 2026)

**Status:** Portal: done 13 Dec 2026. Two paragraphs before the activity define power hours (with the early-afternoon dip line), time-block and set-outcome. Key `power-hours` kept. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part9.ts`, the text above the `power-hours` activity (currently line 39). PT portal and masters. Keep the activity key.

**What:** the activity uses three terms the section never defines: "power hours", "time-block worker" and "set-outcome worker".

**Fix:** add a short paragraph before the activity. Suggested wording:

> "Your power hours are the times of day when you think most clearly and get your best work done. Save them for work that needs your full attention, such as programming, content and anything on the business, and use your lower-energy times for simpler tasks.
>
> People also tend to work in one of two ways. A time-block worker gives a task a set amount of time, then moves on when the time's up, finished or not. A set-outcome worker picks a result and keeps going until it's done. Neither is better. Knowing which suits you helps you plan a week you'll actually stick to."

Optional: a line noting that most people have a natural dip in alertness in the early afternoon, so it's worth planning lighter tasks for that window.

### 25. Part 9, "Outsourcing: when and what": add AI as an option (logged 12 Dec 2026)

**Status:** Portal: done 13 Dec 2026, the suggested paragraph as written. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part9.ts`, "Outsourcing: when and what", after the list of usual first candidates. PT portal and masters.

**What:** the section only lists people to hand tasks to (a VA, someone for social media, a bookkeeper or BAS agent). Setting up AI tools to suit the business is often a cheaper first step.

**Decision (Karl, 12 Dec 2026):** keep it very basic. AI for a PT's business could easily become a part of its own, so this is a short mention only.

**Fix:** add a short paragraph. Suggested wording:

> "Not every hand-off needs a person. AI tools can take a share of the load too, such as drafting captions in your voice, planning a month of content, turning session notes into tidy check-in messages, or writing first drafts of emails and admin. Set them up with your business details and the way you write, and treat what they produce as a first draft to check. Keep clients' personal and health information out of any AI tool unless you're sure it's stored securely."

### 26. PT portal build: a private Business Health dashboard for each PT (logged 12 Dec 2026)

**Status:** Portal: done 14 Dec 2026 (PRs #89 and #90 merged; migration `0030` applied to live 14 Dec 2026 and verified). Masters: rebuilt 14 Dec 2026 (Part 9, both Full masters, the PDF and `.md`); the new files sit beside the originals on Drive for Karl to swap in.

**Where:** the PT portal, plus `part9.ts`, "Tracking your business health" (the paragraph at line 96 and the Business Health Tracker link). PT portal and masters.

**What:** the Business Health Tracker is a Google Sheet with weekly and monthly logs and a dashboard. Karl wants it rebuilt as an interactive dashboard in the portal, the way the metrics sheet became **My numbers**, optional for each PT. Unlike My numbers and My Development, which the PT Manager can see (the Trainer filter on Metrics), this covers a PT's own business and finances, so it stays separate from them.

**Decisions (Karl, 12 Dec 2026):**
- Build it as a portal dashboard, optional for each PT.
- **Fully private, with no sharing switch.** Only the PT can ever see their own dashboard. The PT Manager has no access, not even by request through the portal. If a PT wants to share something, they show it from their own login on their own device. Safer for both parties.

**Fix:**
1. **Rebuild the sheet as a dashboard:** weekly (leads contacted, booked consults, consults reaching a sales chat, sign-ons, paid sessions delivered, active paying clients, recurring revenue, sessions per client), monthly (churn, average length of stay, referrals) and a view against the section's targets.
2. **Fill in what the portal already knows:** leads contacted, consults booked and sign-ons come straight from the PT's own leads, including own leads (item 8). Sessions, clients and revenue are entered by the PT.
3. **Private to the PT only:** no manager view, no sharing setting, no admin screen that shows it, and not included in the Metrics Trainer filter. Say it plainly and honestly on the page, e.g. "Only you can see this in the portal. The PT Manager can't. Like any app, the system administrator has technical access to the database, but your dashboard is never viewed."
4. **Enforce it in the database, not just the screen:** RLS so only the owning PT can read or write the rows. Manager and admin accounts are blocked at the database level. Add the assertion to `supabase/reconcile/01_audit_live_schema.sql`.
5. **When a PT leaves:** let them export their data, then delete it.
6. **Update Part 9:** point the link at the dashboard, describe it accurately, and say it's private to each PT. The figure rule applies to any example targets shown.

**Note:** Karl's own Kinetic Hustl dashboard (calendar, portal and Xero) could start from this rather than being built separately.

**Built (13 Dec 2026):**
- `/admin/business-health`, nav **Business health**, trainers only. Weekly log (sales chats, paid sessions, active paying clients, recurring revenue, notes), monthly log (clients at start, new, lost, referrals, why people left), and a dashboard of the latest week and month against targets, plus contacted-to-booked and booked-to-signed-on over the last 4 weeks.
- **Auto-filled from the PT's leads:** leads contacted (first contact), consults booked (first Comp. Booked), sign-ons (first Converted), each in the Brisbane week it first happened, own leads included. Consults reaching a sales chat stays PT-entered, with the portal's Attended count shown beside it as a prompt.
- **Churn** is lost over clients at start, as the sheet had it. **Average stay** is now worked out from churn (1 over the pooled churn of the last 12 logged months) rather than typed in. **Revenue** is entered, not estimated: the sheet's estimate needed a session rate and app fee, and the portal doesn't hold a PT's prices.
- **Targets (settled from the sheet's own Targets & Settings tab):** each PT's own, editable, starting from the sheet's ballparks (25 clients, 25 sessions a week, 2 sign-ons a week, 2 sessions per client, 50% booking and sign-on rates, churn under 5%, 12-month stay, 2 referrals a month) plus Part 9's 5 leads a week. Revenue target starts blank, since it depends on what the PT charges. Framed on the page as starting points, not rules.
- **Privacy:** migration `0030_business_health.sql`. Rows keyed on `auth.uid()`, not `trainer_id` (a manager can edit a profile's trainer link; they can't change their own uid). One policy per table, own rows and trainer role only, no `is_manager()`. Audit rows added. Checked on a throwaway database: another trainer, the manager (even relinked to the PT's trainer row), the owner and anon all see nothing. The page says so in Karl's words.
- **Leaving:** CSV download of each log, then type DELETE to remove all three tables' rows. Deleting the auth account cascades too.
- **Part 9 portal copy:** "Tracking your business health" now points at the tab, describes it, and says it's private. The Manager-view note no longer implies the PT Manager can see the numbers: it says to ask the PT to walk them through from their own login. Activity key unchanged.
- **Live (14 Dec 2026):** `0030` applied through the Supabase connector. Full audit 102 checks, 100 PRESENT (only 0007/0008 missing, as expected). Privacy exercised against live as real accounts inside a rolled-back block: the PT reads and writes their own rows, another trainer sees and changes 0, the PT Manager sees 0 and can't write, an owner and staff see 0, anon is denied, delete-all leaves 0. All three tables empty afterwards.
- **Page copy (Karl, 13 Dec 2026):** the page stands alone for PTs who use the portal without the workbook, so its intro no longer mentions Part 9. The privacy box is now one line under the intro ("Only you can see this. The PT Manager can't."), with the full wording, including the system administrator line, moved to "Your data" at the bottom.

### 27. Part 10, "Review and ongoing development": works for new and existing PTs (logged 13 Dec 2026)

**Status:** Portal: done 13 Dec 2026. Opening line, "long after the last page of this workbook" and the first activity prompt reworded (key `biggest-learning` kept). Point 4: the section's manager note now says "when they finish the workbook" rather than "at the end of the 12 weeks" and "the workbook ended" rather than "the onboarding ended". Then, at Karl's request the same day, the two new-starter references were reworded for existing PTs too: the shadowing goal is now "If you're new: aim for 4 hours... across your first 12 weeks", with a line suggesting existing PTs still book shadowing with a trainer whose style differs or who works with the clients they want more of, and its manager note says "new PTs" and adds a line for existing PTs. The development-plan manager note now says the four 1:1 hours for a new PT, or a fortnightly development session for an existing PT. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part10.ts`, the opening paragraphs (currently lines 114 and 115) and the first activity (line 121). PT portal and masters. Do this alongside item 9's masters title change. Keep the activity key.

**What:** the section assumes a new starter: "Twelve weeks ago you walked in with a qualification and a lot of questions", "long after the onboarding is done", and "over these 12 weeks". Existing PTs work through the workbook too (it's optional for them, and used in the fortnightly development sessions).

**Decision (Karl, 13 Dec 2026):** reword so it works for a new PT and an existing one. Keep the depth and the rest of the section.

**Fix:**
1. Opening line, suggested: "Whether you started this workbook with a brand new qualification or years on the floor, you've covered serious ground: who you are as a coach, how to set up and run the business, how to find clients and keep them, how to sell without feeling like a salesperson, and how to look after yourself while you do it."
2. Replace "long after the onboarding is done" with "long after the last page of this workbook".
3. First activity: "What's the biggest thing you've learned about yourself as a coach while working through this workbook?"
4. Check the rest of Part 10 for other "12 weeks" or "onboarding" references.

### 28. PT metrics tab, "My numbers" (built 18 Nov 2026, Karl asked)

**Status:** Portal: done 18 Nov 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** the PT portal, plus Part 6 "Tracking marketing performance".

- Trainers get a **My numbers** tab: the same Metrics page as the PT Manager's, limited by RLS to their own leads. Their 48-hour contact rate, booking, show and conversion rates (each with its count, so small numbers aren't misread), leads by type, leads they found by where, and their own reflection patterns in plain sentences. No leaderboard and no team averages, on purpose.
- The PT Manager's Metrics page gets a **Trainer** filter, which shows exactly what that trainer sees.
- Fix found while building it: the funnel now counts Said no and Agreed to check-in as contacted.
- **Part 6 portal copy changed:** "Tracking marketing performance" points PTs to My numbers. **The Part 6 masters still need this line** when Karl reaches Part 6 in his part-by-part pass.

### 29. Part 6 portal pass (18 Nov 2026, Karl asked once My numbers was confirmed)

**Status:** Portal: done 18 Nov 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `src/lib/onboarding/parts/part6.ts`. Portal only; the Part 6 masters pick these up in Karl's Part 6 pass.

- **Item 1, Part 6:** all 27 em dashes rewritten (commas, colons, full stops). The 3Ps labels and the channel list now use a bold lead-in with a colon. Activity keys unchanged.
- **Item 2:** the avatar section now says the avatar won't describe every client, and is the one person you picture when you write.
- **Item 3: superseded.** The Client Journey Tracker link is replaced with a link to the trainer's **My numbers** tab (`/admin/metrics`), so the copy-link change isn't needed in the portal. Part 6 now says My numbers covers steps 1 to 7 of the journey map (the lead side); steps 8 to 12 (onboarding to loyal client) aren't tracked in the portal.
- **Manager notes:** the tracking note and the journey map note point the PT Manager to the Trainer filter on Metrics instead of the tracker's dashboard.
- **Item 4:** no bare "Fitaz" in Part 6.
- Worth deciding later: whether the Client Journey Tracker stays as an optional tool for steps 8 to 12, or is retired. The example sheet still exists in Drive, view-only.

### 30. Part 10, "Review and ongoing development": revisit Part 1's seven expectations (logged 13 Dec 2026)

**Status:** Portal: done 13 Dec 2026. Part 10's "Review and ongoing development" now lists Part 1's seven expectations and asks for a one-to-five self-rating and the lowest two, with a new activity `expectations-self-rating` (added to `activity-keys.json`, placed first). The manager note opens the wrap-up conversation on it, and Part 1's manager note now names the section. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Where:** `part1.ts` "Expectations over the next 12 weeks" and its manager note, plus `part10.ts` "Review and ongoing development". PT portal and masters.

**What:** Part 1's manager note says "These seven expectations get revisited in the Part 10 wrap-up." They aren't. Part 10 introduces a different list (the six focus areas), and only two map loosely. Part 1's list is about conduct, Part 10's about knowledge, so a PT reaching Part 10's development plan has been told to expect seven and meets six.

**Fix:** add a short self-rating against Part 1's seven expectations to Part 10's "Review and ongoing development", before the reflection questions. Rate one to five on each, note the lowest two. That makes the Part 1 manager note accurate, keeps both lists (they do different jobs), and gives the wrap-up conversation a concrete input. Part 1's manager note already calls the seven a handy self-rating exercise, so the mechanism is implied, just never built.

**Origin:** PT development sessions, logged 13 Dec 2026 (migrated from the Fitaz project doc `claude/workbook-amendments-to-migrate.md`).

### 31. Two one-off sweeps across all 10 parts (logged 13 Dec 2026)

**Status:** Portal: done 13 Dec 2026. Masters: rebuilt 13 Dec 2026; the new files sit beside the originals on Drive for Karl to swap in.

**Result, sweep 2 (cross-references):** every "Part N" reference in all 10 parts checked against its target; all hold once item 30 was built. **Result, sweep 1 (rules that aren't):** three fixes. Part 7's booking checklist said "your 24-hour cancellation policy" in body prose, which reads as the gym's policy; now "your cancellation policy" (Taylor's own scripts keep 24 hours, attributed). Part 8's review manager note called a freebie-for-review "off-brand"; now it just cites Google's review policy, which is the real rule. Part 8's referral manager note said value-add keeps the reward "on brand"; now "about the coaching". Checked and left: insurance and ABN as non-negotiable (gym conditions, and ABN is on the pre-start checklist), CPR and First Aid renewal (contract requirement, not a commercial term), consent before hands-on cueing (a genuine professional rule), "twice a week" (already framed as a recommended default).

**What:** several fixed items were instances of the same two faults, so check for the rest in one pass each rather than one at a time.

1. **Anywhere the workbook asserts a rule, check it actually is one.** Instances found so far: the option lists that read as requirements (items 33 and 37) and the Part 6 discounting manager note calling it "a brand rule" (item 36). A PT who reads "rule" where there isn't one either complies unnecessarily or learns the document overstates, which devalues every genuine rule. Check every list of options in all 10 parts against the figure rule framing in `CLAUDE.md`, and the manager notes too.
2. **Anywhere one part refers to another, check the reference still holds.** Instance found so far: Part 1's note that the seven expectations are revisited in Part 10 (item 30). Cross-references rot quietly because nobody reads two parts side by side.

**Origin:** PT development sessions, logged 13 Dec 2026 (migrated from `claude/workbook-amendments-to-migrate.md`).

### 32. Part 1, Expectations point 7: split weekly and monthly review (logged Sept 2026)

**Status:** Portal and Full master: done (checked 13 Dec 2026). Weekly ten-minute review, monthly feedback and development goals. Migrated from `claude/workbook-amendments-to-migrate.md` for the record.

### 33. Part 1, How to Use This Workbook: options are examples, not requirements (logged Sept 2026)

**Status:** Portal and Full master: done (checked 13 Dec 2026). The standing statement is in Part 1, and Part 3's payment options and pricing foundation carry their own reminder. The sweep of every other option list is item 31. Raised from Dylan Heycox's Newie catch (item 37).

### 34. Part 1, Safety and Emergency Protocols: remove the reference to a separate protocols document (logged Sept 2026)

**Status:** Portal and Full master: done (checked 13 Dec 2026). The section now reads as the protocol itself.

### 35. Part 1, Fire and Evacuation: remove "set off the nearest fire alarm" (logged Sept 2026)

**Status:** Portal and Full master: done (checked 13 Dec 2026). The discover-a-fire steps start with calling 000.

### 36. Part 6, Promotions and Lead Magnets: no-discounting is a recommendation, not a brand rule (logged 2 Nov 2026)

**Status:** Portal: done (the manager note now says "make the case rather than the ruling"; checked 13 Dec 2026). Trainer master: never had the rule wording. Manager cheat sheet: not checked, the rebuild from the portal text covers it.

### 37. Part 2 Ikigai visual and Part 3 Newie payment option (logged Sept 2026)

**Status:** Portal and Full master: done (checked 13 Dec 2026). Part 2 has the four-circle diagram and Taylor's worked example; Part 3 lists Newie with the same treatment as the other options (raised by Dylan Heycox).

### 38. Part 1, "Safety and emergency protocols": add skipping (logged 16 Dec 2026)

**Status:** Portal: done 16 Dec 2026, live once its pull request is merged. Masters: rebuild (Part 1 was last rebuilt on 13 Dec 2026, before this item).

**Where:** Part 1, "Safety and emergency protocols", straight after "Other situations". PT portal and masters (in the masters, under "Other Situations").

**What:** Fitaz Gym now has a skipping rule and the workbook didn't mention it, so new PTs would miss it. It's a genuine gym rule, not a suggestion: agreed with Julie Manners and okayed by Danny on 15 Dec 2026.

**Fix:** Two trainer-facing paragraphs: the rule with the safety reason first, then what to say to someone skipping on the gym floor, including the common sense line. No activity added, so no keys change.

**Class times are left out on purpose.** The text points at the poster by the ropes, so a timetable change means updating one thing, not two.

**Before merging:** get the poster up and the team email out first. The text refers to the poster, and the PTs should hear about the rule from Karl before they read it in the workbook.

**Origin:** Karl, 16 Dec 2026. The full protocol, scripts and team email are in the Claude project doc `claude/skipping-protocol.md`.
