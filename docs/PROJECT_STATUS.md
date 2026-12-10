# Fitaz Gym PT Leads: Project Status

The single source of truth for where this project is up to. Read this first in
any new session, then the workstream-specific handoff note for your task.

## What it is

A lead intake and allocation system for Fitaz Gym's complimentary PT session
offer. New members raise their hand (public form, a **warm** lead), the PT
Manager adds people by hand (**flagged** after a conversation, or **unverified**
new members who haven't asked about PT), or trainers add leads they found
themselves (**own** leads). The PT Manager allocates each gym lead to a trainer,
first contact is due within 48 hours, and the portal then runs the 2-2-2
follow-ups and the 48-hour clock on a no. Built for a five-PT gym, ~30
leads/month. The full lead flow: `docs/pipeline-stage-definitions.md`.

## Live now

- **Public form:** https://pt.fitazgym.com/pt-session
- **Manager/trainer dashboard:** https://pt.fitazgym.com/admin (trainers also
  have **My numbers** at `/admin/metrics`)
- **PT Workbook** (was "PT onboarding", renamed in the nav and headings 18 Nov
  2026; the address is still `/onboarding`): https://pt.fitazgym.com/onboarding
- The `pt-management-two.vercel.app` addresses still work and are what Vercel
  deploys to, but `pt.fitazgym.com` is live and is the address to use and share.
- Everything is deployed and working end to end with real data.

## Stack & hosting

- **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind v4.
- **Supabase**: Postgres, Auth, Row Level Security. Project ref `fbzearypwpjcyrmdivsz`.
- **Resend**: the lead notification emails (trainer allocation, manager daily digest, manager new-lead alert). **LIVE** and sending from `noreply@mail.fitazgym.com` (confirmed 4 Aug 2026 by a real trainer allocation email landing in the inbox). Georgio added the DNS records. **DNS lives at CrazyDomains (Dreamscape), not Shopify** (confirmed 5 Aug 2026); fitazgym.com is connected to Shopify but not bought through it, so the zone is elsewhere. The SPF record had a copy-paste error early on but **has since been corrected** (confirmed 11 Aug 2026 in the CrazyDomains DNS panel): `send.mail.fitazgym.com` now reads `v=spf1 include:amazonses.com ~all` and is Active, alongside the Active `resend._domainkey` DKIM record. SPF and DKIM both pass.
- **Vercel**: hosting + crons in `vercel.json`: daily follow-ups (closes and trainer reminders), daily manager digest, Monday trainer summary, document expiry, Supabase keep-alive. Hobby (free) plan, so each cron runs once a day at most and lands somewhere within its hour.
- **GitHub:** `khoschke/pt-management`. Active branch: `claude/fitaz-gym-pt-leads-76ffhv` (this is also Vercel's production branch; every merge into it auto-deploys). It is protected: changes arrive only by pull request, and only once CI passes. See Working practices.

## Environment variables (names only; values live in Vercel + local .env.local)

Set and working: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
(a new-style `sb_publishable_…` key), `SUPABASE_SERVICE_ROLE_KEY` (a new-style
`sb_secret_…` key), `IP_HASH_SALT`, `PT_MANAGER_EMAIL`.

**Not set yet: `NEXT_PUBLIC_SITE_URL`.** The self-service auth branch needs it
set to `https://pt.fitazgym.com` so recovery and email-change links point at the
custom domain rather than whichever host served the request. Nothing on
production reads it today, so setting it early is harmless.

`RESEND_API_KEY`, `NOTIFICATIONS_FROM_EMAIL`, and `CRON_SECRET` are all set, so
email is fully live. Both the trainer allocation email and the manager daily
digest (Vercel cron) are confirmed sending from the branded
`noreply@mail.fitazgym.com` sender. See `docs/handoff-email-notifications.md`.

## Database

`docs/DATA_MODEL.md` has the entity relationship diagram: every table, its
columns and how they join, verified against the live database. Read that for
the shape of the schema, and this section for what is applied where.

> **This list drifted once. Do not trust it. Verify it.**
> On 12 Aug 2026 this section claimed `0006_trainer_documents.sql` was applied
> to live. It was not, and `/admin/compliance` and `/admin/documents` were
> broken in production as a result. The list is a claim; the evidence is
> `supabase/reconcile/01_audit_live_schema.sql`, a read-only query that reports
> PRESENT/MISSING for every migration's objects. **Run it before you assert
> anything about the live schema, and update the status column below from what
> it returns, not from what you expect it to say.**

Migrations live in `supabase/migrations/`. Status column set from an audit run,
verified row by row against the live project, not asserted.

**Last verified in full: 7 December 2026** (85 checks, 83 PRESENT, only 0007/0008 missing). Every row in this table was
checked against the live database by running
`supabase/reconcile/01_audit_live_schema.sql` through the Supabase MCP server's
`execute_sql`, which reaches the live project straight from a build session.
61 checks: 59 PRESENT, and the only two MISSING are `0007` and `0008`, the
GymMaster pair on an unmerged branch, which are expected to be absent.
(The count moves every time a migration adds its rows. It read 51 when the
query emitted 52, so count it from a run rather than copying the number.)

That took one tool call. **Re-run it rather than trusting this table**, and
update the date above when you do. It is the cheapest possible insurance
against the thing that broke `/admin/compliance` for days in August: a table
that said "applied" about a migration nobody had run.

| Migration | What it adds | On live? |
|---|---|---|
| `0001_init.sql` | trainers, leads, status_history, profiles, rate_limit_log, RLS, triggers | Applied, verified |
| `0002_onboarding.sql` | onboarding_responses, onboarding_part_status, RLS | Applied, verified |
| `0003_trainer_bio.sql` | free-text `bio` column on trainers | Applied, verified |
| `0004_trainer_am_pm.sql` | independent AM/PM trainer availability | Applied, verified |
| `0006_trainer_documents.sql` | PT compliance documents, expiry reminders, `trainer-documents` Storage bucket | Applied 12 Aug 2026, verified, incl. bucket + storage policies. Upload/view/delete exercised end to end on the live site. |
| `0007`, `0008` | GymMaster (`gymmaster_lead_source`, `gymmaster_sync`) | Not applied; unmerged branch |
| `0009_public_access_hardening.sql` | trainer-email column grants, status_history soft-delete guard, trainer_documents self-verify guard, `submit_form_lead` RPC | Applied 12 Aug 2026, **both parts, verified** |
| `0010_trainer_self_profile.sql` | per-trainer self-edit of `bio`/`specialties`: `trainers_select_self` + `trainers_update_self` policies, `guard_trainer_self_update` column-guard trigger | Applied 7 Sep 2026, verified, incl. the guard exercised both ways against live |
| `0011_trainer_self_availability.sql` | widens the self-edit guard to `available_am`/`available_pm` | Applied 7 Sep 2026, verified both ways against live |
| `0012_trainer_pause_leads.sql` | lifts 0011's both-slots-off block so it means "not taking new leads"; grants anon read on the two availability columns so the public picker can hide paused PTs | Applied 8 Sep 2026, verified against live, incl. anon still blocked from `email` |
| `0013_staff_role.sql` | `staff` on the `app_role` enum, the `my_role()` helper, and the three lead/history policies rewritten off `not is_manager()` | Applied 8 Sep 2026, verified against live |
| `0014_development_goals.sql` | `development_goals` and `development_notes`, with no manager write policy on goals | Applied 8 Sep 2026, verified against live, incl. the ownership rule |
| `0015_contract_document_type.sql` | "PT Contract" built-in compliance document type | Applied 8 Sep 2026, verified against live (`contract` row present) |
| `0016_stamp_first_contacted.sql` | widens `record_status_history()` so `first_contacted_at` is stamped on Booked/Completed, not only Contacted, plus a backfill | Applied, verified against live 14 Oct 2026 (trigger body mentions Booked). **This row was missing from this table entirely** until 14 Oct 2026, while the migration was on live and in the audit query. Exactly the drift the warning above is about, in the other direction. |
| `0017_setup_checklist.sql` | PT setup checklist: `setup_checklist_items` (18 seeded), `trainer_setup_checklists`, `trainer_setup_checklist_items`, `setup_item_state` enum, manager-only RLS | Applied 14 Oct 2026, verified against live, all 8 audit rows PRESENT, and the RLS exercised as a real trainer, a real staff member and a real manager. **Applied in four pieces, not one.** See the note below. |
| `0018_lead_status_funnel.sql` | lead statuses: Booked renamed Comp. Booked, Completed renamed Attended, Converted added; `record_status_history()` rewritten to match | Applied 17 Nov 2026 via the Supabase MCP, straight after PR #46 deployed, verified: full audit 62 PRESENT (only 0007/0008 missing, as expected), counts carried across (Comp. Booked 2, Attended 10, Contacted 5, Unreachable 1), all status history intact. |
| `0019_lead_contact_dates.sql` | `leads.allocated_at` and `leads.last_contacted_at`, kept current by the `leads_stamp_contact_dates` trigger, backfilled from `status_history` | Applied 17 Nov 2026 via the Supabase MCP, straight after PR #47 deployed, verified: both columns and the trigger present, all 18 leads backfilled with both dates. |
| `0020_unverified_lead_source.sql` | `lead_source` value `unverified`; goals check rewritten to `lead_source <> 'form' or ...` | Applied 18 Nov 2026 via the Supabase MCP, **before** PR #49 merged (the new Add lead form can save `unverified`, which fails without it; the old code is unaffected). Verified: `lead_source` is form, gymmaster_sweep, unverified; the goals check reads `lead_source <> 'form' or ...`; all 18 leads intact (15 form, 3 sweep, to be re-sorted by hand). |
| `0021_own_leads.sql` | `lead_source` value `own`; `lead_found_via` enum; `leads.found_via` and `found_via_other`; `add_own_lead()` security definer function (trainers only, duplicate check on the last nine phone digits) | Applied 18 Nov 2026 via the Supabase MCP, before the item 8 PR merged. Additive: the old code never calls it. Tested first on a throwaway database (own and unverified-list saves, duplicates blocked, staff and anon refused). |
| `0022_follow_ups.sql` | `lead_status` values Said no and Agreed to check-in; `lead_closed_reason`; follow-up columns on `leads`; `lead_reopens`; trigger `leads_apply_follow_up_rules`; functions `complete_follow_up`, `close_expired_leads`, `reopen_timer_close`; `record_status_history` stamps first contact on the two new statuses | Applied 18 Nov 2026 via the Supabase MCP, before the item 11 PR merged. Tested first on a throwaway database (every path in `docs/spec-item-11-follow-ups.md`). Safe with the old code: it never uses the new statuses, and the trigger only adds a schedule when a lead goes to Contacted. |
| `0023_post_chat_reflections.sql` | `post_chat_reflections` (one per lead; skipped rows stop the prompt repeating); RLS: a trainer reads and adds only on their own leads, nobody edits, the manager reads all and deletes | Applied 18 Nov 2026 via the Supabase MCP, before the PR merged. Additive: the old code never reads it. Tested first on a throwaway database (own-lead insert, another trainer blocked, no edits, manager reads all, anon denied). |
| `0024_reflection_edits.sql` | `post_chat_reflections.updated_at`, trigger `post_chat_reflections_stamp_updated`, and policy `post_chat_reflections_update_trainer`: the trainer who owns a reflection can edit it (Karl, 18 Nov 2026) | Applied 18 Nov 2026 via the Supabase MCP. Tested first on a throwaway database (owner edits, another trainer blocked, ownership fields can't change). |
| `0025_rent_free_weeks.sql` | `rent_free_allowances` (per trainer, set by the PT Manager: weeks per period and the date the period runs from), `rent_free_requests` (one row per week, pending/approved/declined/cancelled, never deleted), `rent_free_status` enum, `rent_free_period_start()`, and the trainer functions `request_rent_free_week()` and `cancel_rent_free_request()`, which hold the rules (future Monday, no duplicates, balance of the period the week falls in). Trainers can't write either table directly. | Applied 7 Dec 2026 via the Supabase MCP, before the PR merged, in two parts (tables, then functions) to stay under the 60s timeout. Verified: full audit 85 checks, 83 PRESENT (only 0007/0008 missing, as expected). Rules exercised against live as real Julie, Dylan, staff, manager and anon inside a block that raised at the end so it rolled back; both tables confirmed empty afterwards. |
| `0026_rent_free_standard_rule.sql` | `rent_free_settings` (one row: weeks of service first, weeks' notice, weeks for year 1, 2, 3... with the last carrying on; **not seeded**, entered by the PT Manager from clause 5 of the contract), `rent_free_adjustments` (once-off plus/minus weeks for one period, with a reason), `rent_free_allowances.weeks_per_period` made nullable (null = follow the standard; a figure = ongoing override) plus `on_hold`/`on_hold_reason` (serving notice or in breach), `rent_free_weeks_for()`, and `request_rent_free_week()` rewritten to check the wait, notice and hold. | Applied 8 Dec 2026 via the Supabase MCP, before PR #82 merged, in two parts (tables, then functions). Verified: every 0025 and 0026 audit row PRESENT. Rules exercised against live as real trainers, the PT Manager and anon inside a rolled-back block (standard by year, notice, wait, once-off, ongoing, hold); all rent-free tables empty afterwards. The standard rule was entered on live at Karl's instruction from clause 5 of the signed contracts. Its figures are in the database only, deliberately not in this doc. No trainer has a commencement date yet. |
| `0027_owner_role.sql` | `owner` added to `app_role`; `is_manager()` accepts manager or owner (compared as `role::text` so it runs in one transaction); `trainer_role_needs_trainer_id` lets an owner have no trainer link; `trainer-documents` bucket now enforces 10 MB and PDF/JPG/PNG itself, since files go straight from the browser. | Applied 8 Dec 2026 via the Supabase MCP. Verified: every 0027 audit row PRESENT. Daniel and Georgio moved from manager to owner the same day; checked as Daniel inside a rolled-back block that `is_manager()` is true and all trainers are visible. |
| `0028_compliance_checklist.sql` | `document_types.required_for` (nobody / pts / everyone); `cpr_first_aid` renamed to `cpr` (keeping its id and documents) and a new `first_aid` type; contract required for PTs, qualification, First Aid, CPR and insurance for everyone; index on `trainer_documents.file_path` (one file can back several documents); `trainer_documents_update_own_pending` (a trainer fixes their own pending upload); `compliance_settings` (weekly missing-document emails, **off** by default) and `compliance_missing_reminders` (send log). | Applied 8 Dec 2026 via the Supabase MCP. Verified: every 0028 audit row PRESENT. Exercised as Dylan and as Daniel inside a rolled-back block: one file filed as two documents, trainer fixes own pending (1 row), self-verify refused, editing a verified doc 0 rows, owner verifies both halves. Henry's separate `First Aid.pdf` moved from CPR to First Aid on live; the two combined certificates (Dylan, Michael) stay as CPR, since their dates are the one-year ones, and need First Aid added with its own date. |
| `0029_drive_copies.sql` | `trainer_documents.drive_file_id`, `drive_synced_at`, `drive_sync_error` (where a verified document's Google Drive copy went, or why it failed); partial index for the daily catch-up. | Applied 9 Dec 2026 via the Supabase MCP. Additive only. |

**The drift is closed and the hardening is deployed.** `0006` had never been
applied despite this doc claiming it was, which left `/admin/compliance` and
`/admin/documents` erroring in production. Both work again, with an upload,
view and delete exercised end to end. `0009` then went in either side of the
code deploy, and two real leads were submitted through the live public form:
one before PART B removed anon's direct insert, one after.

Confirmed from outside with the public key on 12 Aug 2026:
`…/rest/v1/trainers?select=email` returns `42501 permission denied`, while
`…/rest/v1/trainers?select=id,name` still lists the five PTs (the public
form's trainer picker, which had to keep working).

`check_form_rate_limit` still exists but is no longer executable by `anon` or
`authenticated`, and nothing calls it. `submit_form_lead` does the rate limiting
and the insert in one transaction. Leave it or drop it in a later migration; it
is inert either way.

`0005` is permanently unused. It was held for the hardening migration, which has
since been renumbered to `0009` because it rewrites a policy on
`trainer_documents` and therefore has to run *after* `0006`. As `0005` it would
have failed on a fresh setup. GymMaster keeps `0007/0008` untouched. `0010`, `0011`
and `0012` are the trainer self-profile work; `0013` and `0014` are the staff
development pathway, and `0015` is `contract_document_type`, merged via
PR #27. `0016` is `stamp_first_contacted` and `0017` is `setup_checklist`.
Anything new starts at **0030**.

**Work out the next number from disk and from every branch, not from this
line.** It said "starts at 0016" for a month after `0016` was taken, and a
build plan written against it had to be renumbered on the day it was built.
The folder is necessary but not sufficient: `git ls-remote` the branches and
check their `supabase/migrations/` too, because `0007`/`0008` are reserved by
an unmerged branch and that is exactly how a collision gets written.

`0009`'s two-part structure is spent: both parts are on live. It only ever
mattered because a running form was mid-flight between the old insert path and
the new RPC; a fresh project runs the file top to bottom in one go. The runbook
that executed it, `supabase/reconcile/README.md`, is now a record.

**What is not spent is the audit query.** `supabase/reconcile/01_audit_live_schema.sql`
is read-only and takes seconds. Run it before stating what is on the live
database, including before and after merging GymMaster's `0007`/`0008`, which
are the next migrations that will sit in `supabase/migrations/` looking applied
when they are not. **Nothing applies migrations automatically.**

**A session with the Supabase MCP connected can now do this itself** (new,
7 Sep 2026; this is how `0010` was applied and verified). The MCP reaches the
live project over its own channel, so `apply_migration` and `execute_sql` work
even though the workspace still has no outbound network to Supabase (the
`curl`-fails-to-supabase.co gotcha below is unchanged and still true of the app
itself). That means a build session can apply a migration, run the audit query,
and test RLS as a real signed-in user without waiting on a human at the SQL
editor. **Test RLS inside `begin; … rollback;`**: set
`request.jwt.claims` to a real `profiles.id` and `set local role authenticated`
to become that user, then roll the whole thing back. That is what caught the
`PUBLIC`-grant bug in `0010`'s revoke. If the MCP is not connected, a human at
the SQL editor is still the mechanism.

**The MCP's `apply_migration` times out at 60 seconds, and a timeout is not an
answer.** Applying `0017` hit this four times. What it looks like: the tool
returns "timed out after 60s" and you cannot tell from that whether the
migration applied, partly applied, or rolled back. Every outcome happened
during that one apply:

- The first attempt, the whole file at once, timed out and **rolled back
  cleanly**: none of the three relations existed afterwards.
- Split into three, parts 1 and 2 succeeded, and part 3 timed out **half
  applied**: `alter table ... enable row level security` had committed on all
  three relations but none of the three policies had been created. RLS on with
  no policies is fail-closed, so nothing leaked, but the feature was broken for
  managers and the audit would have said so.
- The policies then went in one statement at a time through `execute_sql`,
  which does not have the same timeout, and succeeded.

So: **after any timeout, query the catalog before doing anything else.** Never
re-run blind and never assume either outcome. This is survivable only because
every migration in this project is idempotent, which is the whole argument for
that rule. `0014`'s header makes it on different grounds and they compound.
Prefer `execute_sql`, a statement or two at a time, for policy and grant DDL.

Roles live in `profiles` (`manager` / `trainer`). Managers see/allocate all
leads; trainers see only their own. RLS enforces this at the database level.
Manage logins in-app at `/admin/staff` (manager only), which uses the
service-role client.

## The five real PTs (from their corflutes)

Dylan Heycox, Julie Manners, Shahd Herbert, Karl Hoschke (also the PT Manager),
Michael Hammett. Specialties captured via the shared goal tags + free-text bio.

## Goal / specialty taxonomy

`src/lib/goals.ts` holds ONE shared list used by both the public form and
trainer specialties. This is what powers allocation matching. Since change list
Batch 3 (PR #67, merged 2 Dec 2026) it is three groups: **Goals** (the Kinetic
Hustl waiver list plus "Increase strength"), **Who they work with** and **How
they work**. Each tag has a trainer label and, for the two new groups, a
plain-language `memberLabel` for the request form. Codes are plain text in
`leads.goals` and `trainers.specialties`, with no database enum, so adding a
tag is a change to that one file. Never rename an existing code: saved leads
and profiles hold it. A member must still pick at least one Goal; the other two
groups are optional.

## Design system

- `/admin` and `/pt-session` are deliberately **monochrome black-and-white**
  (brand), Apple-inspired, light-mode only. Tokens in `src/app/globals.css`.
- `/onboarding` is a separate visual layer (`.onboarding-scope`) with its own
  light/dark theme, intentionally distinct from the ops tool.

## Hard-won gotchas (don't relearn these)

- **Trainer availability was never a filter on allocation, until 0012.** Until
  then `suggestTrainer` scored AM/PM as `+5` and nothing more: the pool was every
  active trainer and ties broke on lowest lead load, so a trainer with no
  availability ticked still received leads, and an empty book made them *more*
  likely to win a tie. Both slots off now means "not taking new leads" and is
  filtered before any rule runs. Don't reason about availability from the field
  name; read `src/lib/allocation.ts`.

- **A one-to-one embed comes back as an object, not a list.** PostgREST treats
  a foreign key with a unique constraint as one-to-one, so
  `post_chat_reflections(*)` on a lead returns one object. Reading it as an
  array found nothing and made saved reflections look blank. Use
  `reflectionOf()` (`src/lib/reflections.ts`); check the shape of any new embed
  on a unique key.
- **React resets a form after `<form action={...}>` runs.** On a server error
  (a duplicate, a typo) everything the user typed was wiped. The add-lead forms
  submit by hand through `useLeadForm`
  (`src/app/admin/(dashboard)/components/useLeadForm.ts`), which also turns off
  the browser's own validation bubbles in favour of inline messages. Reuse it
  for any new form that can fail server-side.
- **The Google Drive connector can read and download files and create new ones,
  but can't overwrite an existing file's contents** (`update_file` is metadata
  only). Updating a `.docx` master means downloading it, editing it locally,
  and uploading the result as a new file for Karl to swap in.
- **"use server" files may only export async functions.** Form-state objects
  and their types live in sibling `state.ts` files, never in `actions.ts`.
  Exporting a plain object from a "use server" file 500s on Vercel.
- **Generated columns that add an interval to a `timestamptz` aren't immutable**
  and Postgres rejects them. Use a column default instead (see `first_contact_due_at`).
- **Vercel auto-deploy can silently stall.** If a push doesn't appear in
  Deployments, push again (an empty commit works) to re-trigger.
- **This build workspace has no outbound network** to Supabase, Google,
  GymMaster, etc. You cannot reach *those services* from here. Build, deploy,
  and verify on the live site (which is not network-restricted). **This does
  not mean nothing can be tested**: see the Postgres entry below, which covers
  migrations and RLS without any network at all. **That includes
  the Vercel preview URL**: curling a preview deployment from a build session
  fails with `CONNECT tunnel failed, response 403` at the proxy, so a green
  Vercel status is proof the app *built and deployed*, never proof a page
  renders or a query works. Somebody has to open it in a browser. Confirmed
  8 Sep 2026 while watching PR #28.
- **Postgres 16 IS available in the build workspace, so migrations CAN be
  tested here.** `psql` and `initdb` are installed at
  `/usr/lib/postgresql/16/bin`. No network is needed: `initdb` a throwaway
  cluster in `/tmp`, stub the handful of Supabase objects the migrations assume
  (`auth.users`, `auth.uid()`, the `anon` / `authenticated` / `service_role`
  roles, `storage.buckets`, `storage.objects`, `storage.foldername()`), then
  apply `supabase/migrations/*.sql` in order. **Run it as the `postgres` OS
  user**: `initdb` refuses to run as root, which is the one thing that makes
  this look impossible at first.
  This is worth doing for every migration, and it is not just a syntax check:
  you can `set role authenticated`, `set_config('request.jwt.claim.sub', …)`
  and exercise the RLS policies as a real signed-in user. Doing exactly that on
  8 Sep 2026 caught a wrong two-part instruction in `0010`, proved the
  `not is_manager()` hole was genuinely exploitable, and confirmed the
  development-goals ownership rule refuses a manager's UPDATE. **Reasoning
  about a policy is not the same as running it.**
- **The Supabase MCP server reaches the LIVE project from here.** `execute_sql`
  against project `fbzearypwpjcyrmdivsz` answers "is this actually on live?"
  in one call, with no deploy and no asking anyone to paste output. Used on
  8 Sep 2026 to confirm `0013`, `0014` and `0015`, and to establish that
  `auth.users` has never sent a recovery email. The Resend and GitHub MCP
  servers reach their live services the same way. **Check with these before
  concluding something cannot be verified from a build session**. The
  no-outbound-network note above is about `curl`, not about the MCP tools.
- **A migration in `supabase/migrations/` is not proof it ran on live.** Nothing
  applies migrations automatically; a human pastes them into the Supabase SQL
  editor, and that step has been silently skipped before (`0006`, which broke two
  production screens for days while this doc said it was applied). Run
  `supabase/reconcile/01_audit_live_schema.sql` and believe the output, not the
  file listing and not the table above it.
- **Supabase's new API key format** (`sb_publishable_…`, `sb_secret_…`) works
  with the installed `@supabase/*` versions; they map to the anon and
  service-role roles respectively.

## Small shipped touches

- **Rent-free weeks and a plain-language reflection (branch `claude/laughing-bohr-lq4utz`, 7 Dec 2026; migration 0025 applied to live).**
  - *Reflection:* the post-chat reflection's options no longer use workbook
    jargon. "Where did it stall" (Engage, Frame...) is now "Where did it lose
    momentum?" with plain options, and "Which certainty was missing?" is now
    "What were they still unsure about?" (if it's right for them, if it'll
    work, if they can stick with it). Stored codes are unchanged, so saved
    reflections and the metrics carry across with no migration. The manager's
    Metrics table shows the workbook step in brackets for coaching.
  - *Rent-free weeks* (`/admin/rent-free`, migration `0025`): a trainer asks
    for a week, the PT Manager is emailed, approves or declines on the page,
    and the trainer is emailed back. Shows each trainer's allowance, used,
    booked, waiting and left, and when their period renews. The PT Manager
    sets each trainer's weeks and period date from their own agreement:
    **there is no default and nothing is seeded**, per the figure rule. Unused
    weeks don't carry over. The PT Manager can also log a week agreed in
    person, or withdraw one. Withdrawing an approved week emails the manager.
  - *Set up automatically* (migration `0026`, same PR): every trainer follows a
    **standard rule** entered once on the tab from clause 5 of the PT
    contract (weeks of service first, weeks' notice, weeks per agreement
    year). Per trainer the PT Manager enters only the commencement date
    (pre-filled from the Setup checklist start date where there is one). Two
    adjustments: **once-off** (plus or minus weeks for the current period,
    with a reason the trainer sees) and **ongoing** (a different number every
    period until put back on the standard). **On hold** blocks new requests
    for a trainer serving notice or in breach, as clause 5 says. The
    contract's figures live in the database, never in the code.
  - Clause 5 was checked in the signed contracts (Dylan, Julie, Michael) and
    the Jan 24 and Nov 26 masters, all identical. Karl's own 2020 Fitaz
    Health contract has no rent-free clause.
  - Julie's allowance is set **ongoing** on live at Karl's instruction (8 Dec
    2026): long-standing trainer who returned on a new agreement, so the
    standard rule's year count doesn't reflect her tenure.

- **Google Drive copies of verified documents (9 Dec 2026; migration 0029 applied to live).**
  - Verifying a document copies it into the trainer's folder in the gym's
    shared drive, `PT's / [Trainer] / Contract` or `Certifications /
    Education | CPR First Aid | Insurance | Other`, named for what it is and
    when it expires. Layout agreed with Karl; Blue Card goes in Other.
    Code in `src/lib/drive/` (layout and client tested, no network).
  - One-way and add-only: never moves, renames or deletes anything in the
    Drive. Rows sharing a file share one copy. Missing folders are created.
  - `/api/cron/drive-sync` (daily) catches up anything verified before the
    Drive was connected and retries failures. Managers see "Open in Google
    Drive" on each copied document.
  - **Needs `GOOGLE_SERVICE_ACCOUNT_KEY` in Vercel** (a service account that
    is a Content manager on the shared drive). Until then it does nothing.
    `GOOGLE_DRIVE_PT_FOLDER_ID` overrides the PT's folder if it moves.

- **Compliance checklist, First Aid and CPR split, owner emails (same branch, 8 Dec 2026; migration 0028 applied to live).**
  - *Required documents:* each type says who needs one (Manage document
    types). A missing required document is Action needed. Inactive trainers
    are asked for nothing. Logic in `src/lib/compliance.ts`, tested.
  - *Checklist:* the trainer's My documents and the PT Manager's view of one
    trainer are a card per required document, plus anything else on file,
    each with its own upload button. Renewed certificates drop into
    "Previous versions". Edit fixes type, name or expiry without
    re-uploading (trainers: own pending only). Upload date and uploader
    shown. "Upload several files" guesses each file's type from its name.
  - *First Aid and CPR:* separate types. One certificate is filed once with
    "also covers", making one document per type sharing the file, each with
    its own expiry. Verify and reject apply to both; deleting one keeps the
    file for the other.
  - *Grid:* Compliance shows trainers against required documents on a
    desktop, cards on a phone.
  - *Emails:* expiry reminders now go separately to the trainer (with a link
    straight to that document's upload, `/admin/documents?upload=<type id>`)
    and the PT Manager. A rejection emails the trainer the reason, who
    rejected it, and an upload link. Weekly missing-document emails, each
    item linked, go to trainers who can sign in, Mondays, once the PT Manager
    switches them on from Compliance. Uploads still email the PT Manager,
    now with a link to review.
  - *Owners:* an owner's rent-free decision tells the trainer who decided;
    an owner's lead allocation says who allocated it. Any rent-free change,
    lead allocation or document rejection by an owner sends the PT Manager a
    short "Owner action" email (`src/lib/actor.ts`).

- **Document uploads fixed, and an Owner role (same branch, 8 Dec 2026; migration 0027 applied to live).**
  - *Uploads:* Karl hit an error screen uploading documents. Cause: the file
    went through a server action, which refuses a body over 1 MB (and Vercel
    caps requests near 4.5 MB), so any real scan crashed the page. Every file
    on live was under 1 MB, which fits. Now the browser uploads the file
    straight to the `trainer-documents` bucket under the existing storage RLS
    (trainer into their own folder, manager anywhere), and the server only
    hands out the path and then records the row after confirming the object
    is there and within size. The bucket enforces the limits too.
    `UploadForm.test.tsx` covers it, and fails if the file goes back through
    the server.
  - *Error screen:* `src/app/admin/(dashboard)/error.tsx` keeps the header and
    nav on any dashboard error, with Try again and Back to the dashboard.
  - *Owner:* Daniel and Georgio are `owner`, their real title. Same access as
    the PT Manager everywhere (`is_manager()` in the database,
    `hasManagerAccess()` in the app). They get none of the PT Manager's
    automated emails, which already go only to `PT_MANAGER_EMAIL`, never to a
    role. An owner's decisions now name them (see the entry above).

- **Phone-friendly headers and a safe sign-in redirect (PR #80, 4 Dec 2026).**
  Karl reported having to scroll sideways or zoom out on his phone.
  - *Dashboard:* below `lg` the links, name/role and Sign out sit behind a menu
    button (`DashboardNav.tsx`) that opens a full-width list and closes on any
    navigation. From `lg` up the 18 Nov one-line header with its sideways
    scrolling strip is unchanged.
  - *Workbook header* (`src/app/onboarding/layout.tsx`): a back chevron to
    `/admin` at every width (labelled "Dashboard" from `sm` up). The old text
    link was hidden on phones, so the browser's back button was the only way
    out. The "F" tile is replaced by the Fitaz logo, which swaps to the white
    SVG in dark mode, with "PT Workbook" beside it from `sm` up. The view
    toggle reads "PT | Manager" on phones.
  - *Open redirect fixed:* the login action passed `?redirectTo=` straight to
    `redirect()`, so a link to the real sign-in page could send a trainer
    off-site right after they entered their password. `safeRedirectPath()`
    (`src/lib/safe-redirect.ts`, with tests) allows only a same-site path and
    falls back to `/admin`.
  - Karl confirmed both headers on his phone, on the preview and on live.
  - Check any header change at 390px. The Vercel preview's root is the member
    form; the dashboard is at `/admin` on the preview URL.

- **Member form offers a consultation only (PR #77, 3 Dec 2026).** Karl's call:
  the complimentary offer is currently a consultation (a chat), not a
  consultation plus a starter session. The `/pt-session` heading, intro, page
  titles, privacy line and success message now say "consultation" and drop the
  "train with someone" promise. Staff-facing wording is unchanged. The member
  emails in `docs/emails/` were updated to match in the same PR (all three,
  cms-safe copies regenerated), with new subject lines proposed for emails 1
  and 3. **Live: Karl pasted all three into GymMaster on 3 Dec 2026 and set
  the new subject lines.** Part 7
  updated to match, at Karl's instruction: the cold-call note about the welcome
  emails, the cold-call script, Taylor's worked example and the cold text now
  say "complimentary PT consultation". The general trainer phrase
  "complimentary session" (Part 4, Part 7 status table, "Comp. Booked") is
  unchanged.
- **The 48 hour clock stops once a lead is past first contact.** It used to stop
  only when `first_contacted_at` was stamped, which the DB trigger does only on the
  exact "Contacted" status. A lead advanced straight to Booked/Completed kept
  counting and showed as overdue forever (e.g. a Completed lead reading "Overdue by
  7d"). `getContactClock` now takes the lead status and treats anything past
  New/Allocated as done (`src/lib/countdown.ts`, `AWAITING_CONTACT_STATUSES` in
  `src/lib/types.ts`). This also corrects the board's overdue count, the "Overdue
  only" filter, and the daily digest email, which shared the same logic. The
  board/clock fix needed no migration; it reads status. **Migration
  `0016_stamp_first_contacted.sql`** then follows up on the stored data: the
  status trigger now stamps `first_contacted_at` on Booked/Completed too (not just
  "Contacted"), and the migration backfills existing leads from the earliest
  contacted-status history entry, so the CSV's "First contacted at" column is
  filled. "Unreachable" is deliberately left null (no contact was made). Apply it
  in the Supabase SQL editor like the rest; audit row added for it.
- **Closed leads hide from the lead board by default.** Completed / Not interested
  / Unreachable (`CLOSED_LEAD_STATUSES`) drop off the default view so the board is a
  live "work to do" list; a "Show closed" toggle (or picking a closed status in the
  filter) brings them back. Nothing is deleted. Soft delete stays reserved for
  actually removing a lead (spam, duplicate, removal request).
- **Password show/hide toggle.** Every password field (login, the Account
  change-password form, and the Staff add-manager / add-trainer-login temp-password
  fields) uses a shared `PasswordInput`
  (`src/app/admin/components/PasswordInput.tsx`) with an eye toggle, so staff and
  trainers can reveal what they're typing and hide it again. The Staff temp-password
  fields, which used to be plain visible text, now default to hidden and reveal on
  the toggle.

## Working practices in this repo

- **Read `CLAUDE.md` at the repo root.** Claude Code loads it automatically, but
  a human or another agent reading this doc will not. It holds the rules that
  are easiest to get wrong here and most expensive to get wrong: the figure rule
  and its scope (what the workbook may and may not say about money), that the
  workbook content is hand-authored and must never be regenerated, the migration
  discipline, and the check to run before reporting a fault in a source document.
- Develop on a dedicated branch per workstream and merge it back via PR.
  **Nobody can push straight to `claude/fitaz-gym-pt-leads-76ffhv` any more,
  sessions included.** A branch ruleset called "Production" (set up 2 December
  2026, Settings > Rules) protects the default branch:
  - a pull request is required, with 0 approvals (sessions open PRs under
    Karl's account, and GitHub will not let him approve his own);
  - the **Typecheck, lint, test, build** CI check must pass, and the PR must be
    up to date with production first. When another PR merges, an open one
    shows **Update branch**: click it, let CI run again, then merge;
  - force pushes and deleting the branch are blocked.

  Why: on 2 December 2026 three PRs opened before CI existed merged without it
  ever running, and production went red. CI could report but not stop a
  merge. Now it can. Karl, as admin, can switch the ruleset off in an
  emergency; there is no standing bypass.
- Commit messages end with the Co-Authored-By / Claude-Session trailers.
- Before pushing, run `npm install` (cloud sessions have no `node_modules`),
  then `npx tsc --noEmit`, `npx eslint src`, `npm test` and `npm run build`.
- **Automated tests and CI (set up 19 Nov 2026).** Vitest unit tests live
  next to the code as `src/lib/**/*.test.ts`: lead allocation, the 48-hour
  clock, the 2-2-2 follow-ups and the clock on a no, funnel metrics, document
  expiry and reminders, CSV export, form validation, and a guard on workbook
  activity keys. Pure logic only, so they need no credentials and no database.
  - Run them: `npm install`, then `npm test` (once) or `npm run test:watch`.
  - CI: `.github/workflows/ci.yml` runs typecheck, lint, tests and build on
    every PR and push. It was seen to go red on a deliberately broken test
    before it was trusted. A red CI check on a PR means do not merge.
  - The suite runs in UTC, as Vercel does, so a test that only passes on a
    Brisbane laptop cannot sneak in.
  - `src/lib/onboarding/activity-keys.json` lists every workbook activity key
    that has shipped. Renaming or removing one fails CI, because it orphans
    trainers' saved answers. Add new keys to it.
  - **Component tests (added 2 Dec 2026).** The workbook's two autosaving
    client components, `ActivityField` and `PartStatusControl`, have tests
    beside them as `src/app/onboarding/components/*.test.tsx`, using jsdom and
    React Testing Library. Each was written against one of the three PR #60
    faults and seen to go red with that fault put back: a failed save does not
    crash the page, a failed answer stays unsaved and retries when the tab
    comes back, and a failed status change puts back the saved status. The
    server actions are mocked, so they need no credentials either. They run
    with everything else under `npm test`.
  - How the two kinds share one config: `vitest.config.ts` picks up
    `src/**/*.test.{ts,tsx}` in the node environment. A component test opts
    into the browser-like one with a `// @vitest-environment jsdom` comment on
    its first line, so the unit tests run exactly as before. Render through
    `src/test/CrashCatcher.tsx` to see a crash as text rather than a thrown
    error.
  - **Not covered:** the other React components, real browser behaviour (a
    phone actually suspending a tab) and the live database. A green suite
    still says nothing about production.
- Verify changes in a real browser with screenshots where it matters
  (thoroughness is preferred over speed here).
- **Branches merged via PR delete themselves.** "Automatically delete head
  branches" was turned on 2 Sep 2026, so the branch map should stay honest by
  itself from here. Two things it does *not* cover: a branch merged directly
  rather than through a PR, and any branch abandoned without merging. Those
  still have to be deleted by hand, and their rows removed from the map.
- **A Claude session cannot delete a remote branch.** Every attempt in this repo
  has been refused by GitHub with a 403, and the GitHub MCP server has no
  delete-branch tool. Don't burn time retrying it; hand the branch name to Karl,
  or let the auto-delete above handle it.
- **Checking a change by role: the accounts, and the address.** Karl checks
  role-gated changes himself; nobody else needs to log in.
  - **Trainer view:** Karl's own trainer login.
  - **Staff view:** a **"Test Staff"** account (role `staff`, created 14 Oct
    2026). It's a test account, not a real person on the pathway: leave it
    out of anything real, such as any email that goes to staff.
  - **Manager view:** Karl's manager login.
  - **Check the PR preview, not production.** Each PR has its own Vercel
    preview address (`pt-management-git-<branch>-fitaz-pt-manager.vercel.app`,
    linked in the Vercel bot's comment on the PR). `pt-management-two.vercel.app`
    and `pt.fitazgym.com` run the merged code, so a check there before merging
    tests the old version. The preview uses the same live database, so the same
    logins work, but it is a different address and needs its own sign-in.

## Member email series

Separate from the two internal ops emails in `src/lib/email.ts`. Member-facing
lifecycle emails live in `docs/emails/`, with the strategy, merge tags and
send checklist in `docs/emails/README.md`.

- **Three emails, built and finished.** Day 1 `01-welcome-nurture`, day 10
  `02-plan-not-motivation`, day 30 `03-last-call`, each with an HTML and a plain
  text part. They go to Fitness Passport and standard members alike, and share
  one goal: turn an unverified member into a warm lead by getting them to
  complete `/pt-session`. The complimentary session expires on day 37.
- **Sending and triggering happen in GymMaster**, automated off the member's own
  join date. No integration work is needed in this repo for that.
- **The PTs get the unverified leads after email 2**, around day 11, with anyone
  who already responded stripped out. The emails take the easy conversions and
  the PTs spend their calls on people who need one.
- **LIVE since 1 September 2026.** All three are sending from GymMaster, timed
  off each member's own join date. Merge tags are settled: the templates carry
  GymMaster's own `{58:Member First Name}` syntax, and `{{expiry_date}}` is gone
  because GymMaster cannot do the date arithmetic, so the deadline is worded
  relatively instead. Details in `docs/handoff-email-1-go-live.md`.
- **There is NO unsubscribe, and this is the open risk on the series.**
  Confirmed by Karl on 19 November 2026, from three test sends and their raw
  headers: no link in any footer, and no `List-Unsubscribe` header either. It
  had been recorded here on 1 September as handled by GymMaster, which is what
  released the send; that was wrong. **The series has been sending marketing
  mail to members with no way out since 1 September**, which is a compliance
  problem rather than a nicety, and the reason a member who wants out has
  nothing to click but Report spam.
  **Two things have to go back, and only one is ours.** A visible link in the
  footer is ours, and needs a target: GymMaster's own unsubscribe merge tag if
  one exists, which nobody has found and GymMaster support is the fastest way
  to settle, or a monitored `mailto:` as a fallback that only works if somebody
  actions it. The `List-Unsubscribe` header is a header rather than markup, so
  no template can carry it and GymMaster has to set it. Both went to Danny as
  questions for GymMaster on 19 November 2026,
  `docs/gymmaster-questions-email.md`, and **this is the only thing left open
  on the series.**
  It is also the one item a move off GymMaster does not retire: it is live for
  as long as mail goes out, on whatever platform.
- **The suppression loop is the live process gap.** Confirmed by Karl,
  18 November 2026: the PTs are keeping lead status current, and the weak link
  is downstream of them. A status change on the board does nothing on its own.
  Somebody still has to export, strip the people who have booked, completed or
  said no, and hand GymMaster a list before each send of emails 2 and 3, and
  nothing enforces or even prompts it. So a member can tell a PT no on the
  phone, have that recorded properly, and still be told their session closes in
  seven days. **Parked rather than solved**, see the reasoning in the not yet
  scoped section.
- **The PTs have been briefed twice.** The nurture flow itself on 2 September
  2026, recorded in `docs/pt-nurture-flow-briefing-email.md`, and the Part 7
  lead-process changes on 19 November 2026.
- ~~**The masthead logo is still borrowed.**~~ **Fixed 19 November 2026, and
  verified in delivered mail.** It served from `s1.designmodo.com` from August,
  a stopgap taken while our own copy was undeployed, which left every member
  email depending on a third party's Postcards project staying put. Karl pasted
  the corrected templates into GymMaster himself, and the delivered HTML now
  carries `pt.fitazgym.com/brand/fitaz-gym-logo-official.png` at 230x30, the
  real artwork rather than the trace that briefly replaced it. The buttons kept
  their centring through the paste and the preheader survived on the second
  attempt. Email 3's subject was corrected at the same time.
- **CMS-safe variants** in `docs/emails/cms-safe/` exist because GymMaster
  corrupts pasted HTML and the buttons lose their position. Generated by
  `docs/emails/make-cms-safe.py`, never edited by hand.

Brand assets live in `public/brand/`, documented in `docs/brand-assets.md`.
**Use `fitaz-gym-logo.svg`**, a faithful vector traced from the official artwork
Karl supplied on 18 August 2026. It has the sharp-apex A, the rounded GYM chip,
and the correct wordmark-to-chip gap, and it renders under 1% off the official
raster. The app points at it. `fitaz-gym-logo-official.png` is the raster master
it was traced from, and is what the member emails use, since email clients do
not render SVG reliably.

**The Liberation Sans traces were deleted on 19 November 2026**, including the
`-email` lockup variants and `public/logo-fitaz.svg`. There is now nothing in
`public/` that is not the real mark, which is the point: the email trace got
into the nurture masthead that same day purely because its filename read like
the right answer. Four files remain, listed at the top of `docs/brand-assets.md`.

**This is the primary mark in use.** The earlier Liberation Sans trace that once
carried the `fitaz-gym-logo.svg` filename is gone, replaced by the faithful
vector. That merged with `claude/apple-design-pass-ymnm14`, which has since been
deleted. There is no longer a competing trace anywhere, so nothing needs
guarding on a future merge.

**The re-trace is now done.** The old note here asked for the mark to be
re-traced from vector rather than corrected by eye, because the Liberation Sans
traces differed from the real logo in the GYM chip (rounded, not square) and the
letterforms (a geometric sans, not an Arial-metric face). That work is complete;
see the faithful-vector section in `docs/brand-assets.md`.

## Where each workstream lives (branch map)

Every workstream has its own branch, which is also the session that built it.
Some carry finished work that is not on production yet, so check before starting
anything: the thing may already be built.

### Check this yourself, do not trust the table

**The table below is a snapshot and it goes stale every time anything merges.**
Do not report a branch as unmerged on the strength of it. Run this first:

```sh
git fetch origin
# Cloud sessions clone this repo shallow, which breaks the count below: a
# branch merged before the cutoff reads as unmerged because its ancestry is
# truncated. Unshallow first, or every "Merged" row looks wrong.
git rev-parse --is-shallow-repository | grep -qx true && git fetch --unshallow origin
PROD=origin/claude/fitaz-gym-pt-leads-76ffhv
for b in $(git ls-remote --heads origin | sed 's|.*refs/heads/||' | grep -v fitaz-gym-pt-leads | sort); do
  git rev-parse -q --verify "origin/$b" >/dev/null || continue
  n=$(git rev-list --count $PROD..origin/$b)
  printf "%-46s %s\n" "$b" "$([ "$n" = 0 ] && echo merged || echo "$n unmerged")"
done
```

Zero means everything on that branch is already on production, whatever the
table says. If what you find disagrees with the table, **the command is right**:
fix the table in the same session rather than leaving it to mislead the next one.

**Unless you skipped the unshallow.** Then the command is wrong, loudly and in
the alarming direction. On 19 November 2026 it reported ten merged branches as
carrying 5 to 30 unmerged commits each, every one of them a false reading from
a shallow clone. A session that had trusted it would have rewritten ten correct
rows into a panic. Run `git rev-parse --is-shallow-repository` before you
believe a single "unmerged".

### Snapshot, 2 December 2026 (verified with the command above, on a full clone)

Every remaining row was checked against the command and was right. Three rows
were removed because their branches no longer exist, all deleted on merge:
`claude/gym-nurture-email-design-uw9nvu` (PR #65),
`claude/pt-onboarding-workbook-updates-xmrtqs` and `claude/tender-gauss-hfm632`.
Their work is on production and their detail is under Outstanding.

**No unowned branches remain.** Every branch the command lists either has a
row below or is a live session's working branch. On 2 December 2026 that was
`claude/dreamy-turing-oqa5o0`, the workbook component tests, open as its own
PR.

`claude/modest-tesla-anh612` was deleted on 2 December 2026. Its one commit
added a note to `CLAUDE.md` claiming Supabase stopped auto-granting Data API
access to new tables from 30 October 2026. The live database showed otherwise:
`post_chat_reflections` and `lead_reopens` (both 18 November, no grants in
their migrations) were reachable by `authenticated`, so the note would have
misled. What actually guards the data is row-level security, which is on for
every public table, with every policy scoped to `authenticated`, so `anon`
reads no rows even where a table grant exists.

The unowned branches the 19 November snapshot named are all gone:
`claude/superpowers-setup-jkjgnn` (deleted 2 December 2026, its tests rebuilt
on current code in PR #63), `claude/weekly-fitness-standup-1h0mzj`,
`ccr-9a0af25a-7urz50` and `ccr-a32f1d93-nm4hq5` (deleted 19 November 2026;
`ccr-9a0af25a-7urz50` was recreated on 4 December 2026 for PR #80 and deleted
again on merge), and
`claude/pt-email-nurture-flow-t2e5e7` (merged in PR #64 and deleted with it).

The three branches the August reconciliation left behind
(`reconcile-database-security-deploy-01sf2h`, `security-merge-pending-parta`,
`security-hardening-validation-0ry4cz`) have been deleted, along with
`apple-design-pass-ymnm14` and `claude/practical-mayer-dujpqd`. Their rows are
removed: a merged branch that no longer exists is noise here, and its record is
the commit history.

| Branch / thread | Workstream | State |
|---|---|---|
| `claude/docs-reconcile-live-state` | Branch-map reconciliation | **Merged.** Docs only. |
| `claude/security-hardening-csv-ip-cron` | Security hardening (CSV/IP/cron) | **Merged** (PR #18). CSV formula-injection guard, IP-salt production guard, cron fail-closed + constant-time auth. Also added `docs/handoff-security-hardening.md` for the remaining items. |
| `claude/gymmaster-phase-1-pull-7yuxuy` | GymMaster integration | **4 unmerged** (was 3; re-counted 18 Nov 2026). Phase 1 pull scaffolding plus migrations `0007` and `0008`, which keep those numbers. |
| `claude/pt-team-onboarding-rw5awg` | PT team update email | **Merged.** The team update email and the login details email, from `docs/handoff-pt-team-update-email.md`. Both were sent on 12 August 2026; the files are kept as the record of what went out and as the template for the next trainer who joins. |
| `claude/handoff-email-notifications-9m67a6` | Branded HTML notification emails | **Merged** (PR #4). Replaced the plain-text ops emails with branded HTML plus a dashboard link. |
| `claude/pt-document-expiry-feature-ppsy30` | PT compliance documents with expiry reminders | **Merged** (PR #8). |
| `claude/availability-am-pm-model-yj1dby` | Trainer AM/PM availability | Merged. |
| `claude/trainer-portal-handoff-doc-o0on8j` | Editable trainer pages (scoping) | Merged. Scoping note only; the build is the branch below. |
| `claude/pt-onboarding-dashboard-9wwl17` | PT onboarding workbook | Merged and live. |
| `claude/handoff-trainer-profiles-link-buudia` | Trainer profile links | Merged. |
| `claude/project-pause-prevention-083n5y` | Supabase keep-alive cron | Merged and live. |

### Migration order, already sorted

Three unmerged branches each added their own `0004_`, which would have
collided on merge. They have been renumbered, and `0004` was never free
anyway because `0004_trainer_am_pm.sql` merged with the availability work.

| Number | Migration | Branch |
|---|---|---|
| 0004 | `trainer_am_pm` | merged, on production |
| 0005 | (none) | permanently unused (see below) |
| 0006 | `trainer_documents` | merged; **applied to live 12 Aug 2026, verified** |
| 0007, 0008 | `gymmaster_lead_source`, `gymmaster_sync` | `gymmaster-phase-1-pull-7yuxuy` (already numbered correctly, no renumber needed) |
| 0009 | `public_access_hardening` | merged; **applied to live 12 Aug 2026, both parts, verified** |
| 0010 | `trainer_self_profile` | applied to live 7 Sep 2026, verified |
| 0011 | `trainer_self_availability` | applied to live 7 Sep 2026, verified |
| 0012 | `trainer_pause_leads` | applied to live 8 Sep 2026, verified |
| 0013 | `staff_role` | staff pathway (PR #28). **Applied to live 8 Sep 2026.** Run it whole; safe to re-run |
| 0014 | `development_goals` | development goals (PR #28). **Applied to live 8 Sep 2026, verified** (enum, both relations, RLS on both, all 6 policies, composite FK). Safe to re-run |
| 0015 | `contract_document_type` | "PT Contract" document type (PR #27). **Applied to live, verified 8 Sep 2026** (the `contract` row is in `document_types`). Safe to re-run |
| 0016 | `stamp_first_contacted` | lead first-contact stamping (PR #43). **Applied to live, verified 14 Oct 2026.** Safe to re-run |
| 0017 | `setup_checklist` | PT setup checklist. **Applied to live, verified 14 Oct 2026.** Safe to re-run, and it had to be |
| 0018 | `lead_status_funnel` | Batch 1 status cleanup. **Applied to live, verified 17 Nov 2026.** Safe to re-run |
| 0019 | `lead_contact_dates` | Batch 1 weekly email dates. **Applied to live, verified 17 Nov 2026.** Safe to re-run |
| 0020 | `unverified_lead_source` | Third lead source (Part 7 amendments item 7, PR #49). **Applied to live, verified 18 Nov 2026.** Safe to re-run |
| 0021 | `own_leads` | Trainers add their own leads (Part 7 amendments item 8). **Applied to live, verified 18 Nov 2026.** Safe to re-run |
| 0022 | `follow_ups` | 2-2-2 reminders and the 48-hour clock on a no (Part 7 amendments item 11). **Applied to live, verified 18 Nov 2026.** Safe to re-run |
| 0023 | `post_chat_reflections` | Post-chat reflections (Part 7 amendments item 18). **Applied to live, verified 18 Nov 2026.** Safe to re-run |
| 0024 | `reflection_edits` | Trainers can edit their own reflections. **Applied to live, verified 18 Nov 2026.** Safe to re-run |

Merge in that order and Supabase stays in step. GymMaster is deliberately in the
middle rather than last: its numbers were already written and pushed, and moving
the hardening migration was free by comparison.

**Why the hardening migration is `0009` and not `0005`.** It rewrites the
`trainer_documents_insert` policy, and that table is created by `0006`. Numbered
`0005` it would run before the table existed and fail on any fresh setup, which
is precisely how the live-DB drift surfaced. It has to sit after `0006`, and
`0009` was the first free slot that left GymMaster's `0007/0008` alone. `0005` is
now retired rather than reserved: don't fill it.

`0009_public_access_hardening.sql` ran in two parts around the code deploy
(PART A → deploy → PART B). Both are on live; the runbook that executed it,
`supabase/reconcile/README.md`, is now a record rather than a task.

**`0013` and `0014` went on to live on 8 September 2026.** Both run whole, in
one go each, and both are now safe to run twice: `0014` is idempotent
throughout and `0013`'s policy drops are guarded with `if exists`. That was
added after applying `0014` raised `type "development_goal_status" already
exists`, which is a useless error precisely because the failing statement is
the first in the file whether the previous run finished or died immediately
after it. The database turned out to be fine; the migration was the problem.

An earlier note here claimed `0013` needed a two-part run because Postgres will
not let a new enum value be used in the transaction that adds it. That rule is
real but does not apply: nothing in `0013` references `'staff'` after adding
it, so the file commits in a single transaction. Confirmed by executing the
whole migration chain against a local Postgres 16.

## Outstanding / next up

### Part 7 workbook amendments (15 to 18 Nov 2026, branch `claude/tender-gauss-hfm632`)

Karl's running list is `docs/workbook-amendments-part7.md`, with every decision
recorded against its item. **Everything below is merged and live** (PRs #49,
#51, #52, #53, #54, #55; migrations `0020` to `0024`, all applied to live and
verified). Karl tested each PR on its Vercel preview before merging.

**In one paragraph, for the next session:** Part 7 of the workbook was
rewritten around how leads now actually work. That meant building the portal
to match: three lead types plus trainers' own leads, automated 2-2-2
follow-ups with a 48-hour clock on a no, one confirmed way to close a lead as
Not interested, an optional post-chat reflection, and a "My numbers" tab so
each trainer sees their own funnel. Part 6 got its pass too. The Part 7 `.docx`
masters are rebuilt in Drive; the combined masters wait for Karl's full pass.

- **Workbook copy (`part6.ts`, `part7.ts`, `part8.ts`):** items 5, 6, 7, 10,
  12 to 18. Part 7 now opens with "How a lead moves through the portal", the
  one page to update when the process changes. The Mel examples are renamed
  (Isabel and Raj in Part 6, Corey and Frankie in Part 7, Jane in Part 8), every
  em dash in Part 7 and the workbook page text is gone, and activity keys are
  unchanged.
- **Lead types (`0020`, `0021`):** form (warm), `gymmaster_sweep` shown as
  **Flagged**, `unverified` (the only cold type) and `own`. The PT Manager's
  Add lead asks for Flagged or Unverified, and a Lead type control re-sorts
  hand-added leads. Trainers add their own leads through `add_own_lead()`,
  which allocates to them and refuses a phone number already in the portal
  (closed leads included, so opt-outs can't come back in) without saying who
  has it.
- **Follow-ups (`0022`, spec `docs/spec-item-11-follow-ups.md`):** Said no and
  Agreed to check-in; the 2-2-2 schedule on the lead; automatic closes
  (`close_expired_leads()`, from the daily `/api/cron/follow-ups` and on every
  board load); one confirm dialog for every close as Not interested, which
  adds a dated "Communication ended" note; the PT Manager's Reopen for timer
  closes only. The rules are enforced in the trigger
  `leads_apply_follow_up_rules`, not just the app.
- **Post-chat reflections (`0023`, Karl, 18 Nov 2026):** when a lead moves on
  from Attended, the allocated trainer gets an optional prompt at the top of
  the lead panel: how it went, where it stalled, which certainty was missing,
  and what they'd do differently, typed or dictated with the keyboard's own
  microphone (a browser Speak button was tried and dropped on 18 Nov 2026: the
  browser's speech recognition was too inaccurate; a paid transcription
  service is the upgrade path if PTs want it, with a privacy check first, as
  the audio would include client details). Only text is stored. Skip stops it asking again,
  but the trainer can still add one later, and can edit a saved one (`0024`).
  The PT Manager reads each one on the lead and sees per-trainer patterns on
  `/admin/metrics`. Watch the skip rate: if most are skipped, the prompt is too
  long or comes at the wrong moment.
- **My numbers (18 Nov 2026):** trainers have their own Metrics tab
  (`/admin/metrics`, nav "My numbers"), limited by RLS to their own leads and
  reflections, with no team comparisons. The PT Manager's Metrics page has a
  Trainer filter showing exactly what each trainer sees. Part 6's tracking
  section points to it (its masters still need the line).
- **Part 6 portal pass (PR #55):** "Tracking marketing performance" links to
  each trainer's My numbers instead of the Client Journey Tracker, and says it
  covers steps 1 to 7 of the journey map. All 27 em dashes rewritten (item 1),
  the avatar line added (item 2), item 3 superseded. The Part 6 `.docx`
  masters are untouched and pick this up in Karl's Part 6 pass. **Open
  question:** steps 8 to 12 (onboarding to loyal client) aren't tracked in the
  portal; decide whether the tracker stays as an optional tool for them or is
  retired.
- **Workbook links open in a new tab** (PR #55), so a trainer keeps their place
  in the workbook. Only links to another workbook page stay in the same tab
  (`src/app/onboarding/[part]/page.tsx`).
- **Smaller portal changes from Karl's testing:** the add-lead forms show inline
  errors, keep what was typed on an error and close only with the X
  (`useLeadForm`); the dashboard header is solid and one line, with "PT
  Workbook" in the nav; the lead panel header is solid; the grey "Contacted"
  clock pill is hidden once first contact is made; the funnel counts Said no
  and Agreed to check-in as contacted.
- **Masters:** the two per-part Part 7 masters are rebuilt and uploaded beside
  the originals as "(updated 18 Nov 2026)" copies for Karl to check and swap
  in (tooling and method: `tools/workbook-masters/`).
- **Combined masters, PDFs and `.md`: deliberately deferred (Karl, 18 Nov
  2026).** Karl is working through the workbook part by part and amending each
  as he goes. **Once every part has been through that pass**, he will replace
  each part's section in both combined masters (`Fitaz Gym PT Onboarding
  Workbook (Full).docx` and `... PT Manager Cheat Sheets (Full).docx`) and
  regenerate the full PDFs and `.md` in one go. Until then the combined masters
  are expected to lag the per-part sources: don't treat that as drift, and
  don't regenerate them part by part.
- **Unverified lead import (change list Batch 2, 19 Nov 2026).** The PT
  Manager uploads GymMaster's weekly New Members report at `/admin/import`
  ("Import unverified" on the lead board) after email 2. It previews every
  row, skips anyone already in the portal by phone (last nine digits) or
  email, whatever their status and including removed leads, so form
  responders and opt-outs can't come back in, and suggests a trainer per lead
  (taking leads, lightest load, counted as it goes). Nothing saves until
  Import. Leads land as Unverified and Allocated, with the join date and
  membership in the notes, and each trainer gets one email listing their new
  leads (`sendTrainerUnverifiedBatchEmail`). No migration. Tested on a
  throwaway database (manager insert, allocation stamps, trainer sees and
  works it, trainer refused) and against the real 1 to 7 Nov report (9 rows,
  1 already in the portal). **Merged 2 Dec 2026 (PR #68) and in use:** 11
  leads came in through it that day.
  **The Google Sheet is retired as is (Karl, 3 Dec 2026).** No names from it
  were imported. Karl's reasoning: the data has to start somewhere, and
  starting from the portal as it stands is cleaner than back-filling from an
  arbitrary point in the past and disrupting leads trainers are already
  working. So the portal's unverified history begins in late November 2026;
  anything earlier lives only in the Sheet. Don't treat that gap as missing
  data, and don't offer to import the Sheet.
- **Em dash sweep (change list Batch 0, 19 Nov 2026).** Every em dash, spaced
  en dash and dash entity is gone from the repo: workbook Parts 1 to 5 and 8 to
  10, all portal UI copy and email subjects, code comments, docs and migration
  comments (622 in 65 files). The staff preview showed them because the
  activity prompts had them typed in; there is no markdown typographer in the
  pipeline (`Prose.tsx` is hand-rolled), so `--` was never the cause. The live
  database's content tables, functions and comments are clean; 3 of 116 PT
  answers in `onboarding_responses` contain one and were left alone, as they
  are the trainers' own words. **The Drive masters were already clean**: all 20
  per-part sources and both combined `.md` files have none, so the dashes were
  portal drift from the condensation, and no master needed rebuilding.
  **Guard:** `tools/check-no-em-dashes.mjs` runs as `prebuild`, so a Vercel
  deploy fails if one comes back (also `npm run check:dashes`). Empty values
  that used to show as a dash now read "n/a". Change log line for the combined
  masters at Karl's next regeneration: "November 2026. Removed all em dashes
  from the workbook masters and the PT portal." **Merged 2 Dec 2026 (PR #66).**
- **Trainer tags in three groups (change list Batch 3, merged 2 Dec 2026, PR
  #67).** New "Who they work with" and "How they work" groups beside Goals
  (taxonomy above), shown as grouped chips in `SpecialtyPicker`, which the
  roster editor, My profile and both Add lead modals share. The request form
  asks two optional questions in member wording. Small group and partner
  training is "(up to 3)" and only for trainers whose business offers it.
  **Trainers tick their own tags; nobody was pre-tagged (Karl's call).** The
  bio is relabelled "How a member should hear about you", with helper text
  telling trainers to put what the tags don't cover (rehab, boxing,
  certifications) there. Allocation reasons now say "shares N tags". No
  migration. **As of 3 Dec 2026 no trainer had ticked a new tag.** The email
  asking them to, `docs/pt-profile-tags-update-email.md`, was sent on 3 Dec
  2026, deadline Friday 11 December, with a team chat message to go with it. **Check after 11 Dec:** if the new tags are still
  empty, member picks in those groups match nobody and the feature is inert.
- **Whole-workbook items, for their own thread:** 1 (em dashes: **done
  everywhere, 19 Nov 2026**, see "Em dash sweep" below), 4 ("Fitaz" to "Fitaz Gym": none left in Parts 6
  and 7; the other parts and masters unchecked), and the rest of 9 (the "PT
  Workbook" rename is done in the nav, the workbook header and the overview;
  page titles elsewhere, the document title line in the masters, and link
  paths with redirects are not). Items 2 and 3 are done (item 3 by the My
  numbers link).
- **Watch:**
  - Whether trainers actually press Done and record the permission answer. The
    timer closes are the signal: a run of them means the clock is being missed,
    not that leads are saying no.
  - Leads contacted before 18 Nov 2026 have no 2-2-2 running until a trainer
    presses "Start the 2-2-2" on them.
  - The daily follow-up email adds Resend volume. The free tier is 100 a day,
    which this gym is nowhere near, but the limit is real.

- ~~**PT setup checklist, tracked per trainer**~~: **DONE and LIVE, 14 Oct
  2026.** Merged (PR #45) and deployed to production; Vercel reports the
  deployment on the merge commit completed, and Karl walked the screens
  through on the Vercel preview before merging, against the live database.
  Migration `0017` applied to live and verified. The paper operational
  checklist (contract, accounts, bond, Business Pack, uniform, systems access,
  profiles, certs, rent) is now an editable tick-off form at **`/admin/setup`**,
  manager-only, with a per-trainer screen at `/admin/setup/[trainerId]`.
  - **Called "Setup", never "onboarding".** The workbook at `/onboarding`
    already owns that word and the nav says "PT Workbook" (was "PT onboarding"). Tables and
    types are all `setup_*`. Keep it that way: a second "Onboarding" tab is the
    confusion `docs/handoff-onboarding-checklist-tracking.md` was written to
    prevent.
  - **v1 is manager-only and that is enforced in RLS, not by the absence of a
    route.** All three tables carry an `is_manager()` policy and nothing else.
    The audit query asserts the negative: no policy on any setup relation may
    mention `my_trainer_id`. Verified on live as a real signed-in trainer, who
    sees zero rows and is denied `42501` on write **even for their own
    trainer_id**, and as a real manager, who sees everything.
  - **Why that matters:** the checklist touches the bond, the Business Pack and
    the rent ramp. If anyone adds a trainer-facing view, that audit row goes
    MISSING and the figure rule in `CLAUDE.md` has to be read first. The
    seeded labels carry **no dollar figures** and there is **no rent amount or
    per-trainer rent figure anywhere in the schema**: the rent ramp is week
    ranges and percentages computed from `start_date`, and the amounts stay in
    the contract.
  - **Three states per item, not a boolean** (`pending` / `done` /
    `not_applicable`), because the source document says "Fitaz email signature
    (if applicable)" and without N/A a checklist can never read as complete.
  - **The four items that overlap existing features show live evidence beside
    the tick and never tick themselves.** Signed contract reads
    `trainer_documents` for a `contract`-type upload, Received certs reads the
    compliance documents, Completed onboarding program reads
    `workbookPercent()`, and Profile reads the bio and specialty tags off the
    `trainers` row. An automatic tick would be a second source of truth for "is
    this done" that a manager could not correct. Full reasoning in
    `src/lib/setup.ts`.
  - **"Profile" is their bio and specialty tags, not a GymMaster profile.** It
    is the source content, and two later items are its outputs: the Coaches
    Board corflute on the gym wall and their profile on
    fitazgym.com/pages/personal-trainers. The five original PTs' `trainers`
    rows were built from their corflutes, so it is the same material going the
    other way. Don't re-guess this: it was guessed wrong once.
  - **Staff on the development pathway have no checklist until promotion.**
    Almost none of the 18 items is true of one, and the two that are read live
    state keyed on `trainer_id`, which does not change at promotion, so a
    promoted staff member's checklist appears already reflecting their real
    position. `promoteStaffToTrainer` seeds the header with that day as the
    start date.
  - **Archiving follows `trainers.active`** and invents nothing. Deactivating
    never touches the record; inactive trainers move to a "No longer active"
    group and stay editable.
  - Plan and the roads not taken:
    `docs/handoff-onboarding-checklist-build-plan.md`. **Still not built, and
    deliberately:** any trainer-facing view, a manager-editable item list, rent
    amounts, auto-ticking, a roster badge, a stall nudge in the daily digest,
    and a print view.
  - **Take-up, read off live on 18 Nov 2026, a month after it shipped: one
    checklist started, no items ticked, none completed.** Recorded because it
    is the one number that decides whether this feature was worth building,
    and because it is precisely the failure the screen was designed to make
    visible: a setup checklist does not die by never being created, it dies by
    being created and then never touched. Nobody has joined the roster since it
    shipped, so there has been nothing to work through, and that is the
    innocent reading. **Check this again when the next trainer starts.** If it
    is still untouched after a real new starter has gone through, the tool is
    not the thing that was needed, and the honest move is to say so rather than
    to add the stall nudge and alert an unused screen at somebody.

### ~~Batch 1 from the change list~~: DONE (opened 14 Oct 2026, closed 3 Dec 2026)

**All four items are live and verified, and the thread is closed.** Everything
below is the record. The Monday trainer summary sent cleanly on 23 and 30 Nov
2026 (five delivered each week, Karl CC'd on all but his own). Trainers
cleared the old Attended and stale Comp. Booked leads after the heads-up email
(`docs/pt-lead-status-update-email.md`). The funnel has since been extended by
the Part 7 work (Said no and Agreed to check-in, `0022`). The current list and
meanings live in `docs/pipeline-stage-definitions.md` and `STATUS_DEFINITIONS`,
not in the Q1 decision below.

Four portal changes, three from Dylan. **[4] is shipped. Karl answered Q1 to Q3
on 17 Nov 2026 (decisions below). [1]+[2] shipped (PR #46, migration `0018`
applied and verified 17 Nov). [3] shipped (PR #47, migration `0019` applied and
verified 17 Nov). The Monday 7am cron (`0 21 * * 0` UTC in `vercel.json`) was
added once Karl had read and approved a sample. Vercel's Hobby plan fires a
cron somewhere within its hour, so it lands between 7 and 8am Brisbane.**

**Decisions (Karl, 17 Nov 2026):**

- **Q1, statuses.** Final funnel: New, Allocated, Contacted, Comp. Booked,
  Attended, Converted, Not interested, Unreachable. Booked is renamed Comp.
  Booked, and Completed is renamed Attended (the counts suggested trainers used
  it that way). Converted is new. Each trainer then moves any of their Attended
  leads who actually signed up to Converted. Each status has a one-line meaning
  (`STATUS_DEFINITIONS` in `src/lib/types.ts`), shown on hover and under the
  status dropdown. "Contacted" means reached out, replied or not, to match the
  48 hour rule. There's no "no-show" status: booked-but-never-attended is
  counted from `status_history`.
- **Q2, dates.** Add `allocated_at` and `last_contacted_at`, backfilled from
  `status_history` (option A), and add a "Log contact" button so a follow-up
  with no status change still counts.
- **Q3, weekly email.** Leave Unreachable out, along with Converted and Not
  interested.
- **Attended is a waiting room (Karl, 17 Nov 2026).** Its hint reads "Session
  happened, decision pending". Trainers tick through it even when the outcome
  is instant, because it is the only thing that tells a no-show from "came and
  said no". The weekly email flags an Attended lead with no decision after
  more than `ATTENDED_DECISION_DAYS` (7), and a Comp. Booked lead booked more
  than `COMP_BOOKED_CHECK_DAYS` (7) ago. Each flag says what to do next, since
  the likeliest cause is an outcome nobody recorded. Karl read the sample
  email and approved it on 17 Nov 2026.
- **More statuses:** keep it simple for now and build on it later. The
  candidates are listed at the end of this section.

The changes, as briefed:

- **[1] Add an "Attended" status** between "Comp. Booked" and "Converted":
  records that a first session actually happened. Attendance can't be
  backfilled, so this is the urgent one.
- **[2] Remove "Interested"**, moving those leads to "Contacted". Briefed final
  list: Contacted, Not Interested, Comp. Booked, Attended, Converted.
- **[3] Weekly lead summary email to each trainer**, Mondays 7am Brisbane, CC
  Karl. Active leads only. Per lead: name, status, last contacted, assigned
  date. Header: count of active leads. Send even with no leads ("no active leads
  this week").
- **[4] Hide "My development" from trainers.** Done, merged (PR #44) and checked
  on the preview 14 Oct 2026 as a trainer (tab gone, address redirects) and as
  staff (unchanged). One switch,
  `TRAINERS_SEE_OWN_DEVELOPMENT` in `src/lib/auth.ts`, hides the tab and
  redirects trainers off the route. Staff and the manager are unchanged.

**What orientation found (verified against code and live, 14 Oct 2026):**

- **The briefed status list is the Google Sheet's, not the portal's.** It
  matches the "PT Lead Form" spreadsheet described in workbook Part 7. The
  portal's `lead_status` enum is, on live:
  New, Allocated, Contacted, Booked, Completed, Not interested, Unreachable.
  "Interested", "Comp. Booked" and "Converted" do not exist, so [2] has no rows
  to migrate. Live counts on 14 Oct: Contacted 3, Booked 3, Completed 1,
  Unreachable 1 (8 leads, none deleted).
- **Keep New, Allocated and Unreachable**, whatever the answers. New and
  Allocated drive the 48 hour clock, the digest and allocation. Unreachable
  deliberately keeps a lead in the GymMaster email flow
  (`docs/pt-nurture-flow-briefing-email.md`).
- **Neither date field exists.** There's no `last_contacted_at` and no
  `allocated_at`. `first_contacted_at` is stamped once. The first allocation is
  in `status_history`, but a reassignment of an already-contacted lead leaves no
  trace. There is also no "log contact" action: trainers can only change status
  or edit notes.
- **Every status-by-name reference** a change to the enum must update in the
  same pass:
  - `LEAD_STATUSES`, `AWAITING_CONTACT_STATUSES` and `CLOSED_LEAD_STATUSES` in
    `src/lib/types.ts`.
  - The badge map in `Badges.tsx` (typed, so the build catches a gap).
  - **`ACTIVE_LOAD_STATUSES` in `src/app/admin/(dashboard)/page.tsx`**, a bare
    string list that would *silently* drop a renamed status from trainer
    workload counts.
  - **The `record_status_history` trigger (0016)**, which stamps
    `first_contacted_at` on Contacted/Booked/Completed and would silently stop
    on a renamed value.
  - `actions.ts` (New → Allocated), the CSV, the audit SQL, the README, and
    the briefing email.
- **The weekly email reuses the daily digest's mechanism.** That's a Vercel cron
  in `vercel.json` hitting an `/api/cron/*` route that sends through Resend in
  `src/lib/email.ts`. Monday 7am Brisbane is `0 21 * * 0` UTC. On the Hobby plan
  a cron fires somewhere within its hour, as the daily digest already does.

**The three questions, as they were asked (answered above):**

- **Q1. Which portal statuses change, and what does "Completed" mean today?**
  - If Completed means "came to the comp session", Attended already exists under
    that name and the missing status is Converted. The proposal is then: rename
    Booked → Comp. Booked, rename Completed → Attended (and take it out of
    "closed"), add Converted (closed), and keep the rest.
  - If Completed means "signed up", then rename it to Converted and add Attended
    before it.
  - Either way, record a before/after count per status in the migration.
- **Q2. Backfill for the new date columns.**
  - Proposal for `allocated_at`: stamp it whenever the assigned trainer changes,
    and backfill from the first "Allocated" history row (all 8 live leads have
    one).
  - Proposal for `last_contacted_at`: stamp it on any status change past
    Allocated, and backfill from the latest such change. Leads with none read
    "Not yet contacted" rather than a guessed date.
  - Also: add a "Log contact" button, so a follow-up with no status change
    counts?
- **Q3. Does "active" for the weekly email also exclude Unreachable?** The
  proposal is yes, matching what the board treats as closed.

**Build order once answered:** [1]+[2] in one PR (status migration plus every
reference above), then [3] (needs the final status set and the date columns).
After that, in this order:

- **Generate a sample weekly email from real data for Karl to read before it is
  scheduled.**
- **Workbook Part 7: rewritten and merged (18 Nov 2026). See "Part 7 workbook
  amendments" at the top of Outstanding.** The note below is kept as the record
  of what that thread was handed. ~~Being rewritten in a separate thread (Karl, 17 Nov 2026).
  Do not edit `part7.ts` from here.~~ The two flags below are Karl's to decide
  when the Part 7 work reaches them. If his decision means the portal changes,
  that's fine: come back to the Batch 1 thread, or any portal thread, and build
  it then. That thread works from Karl's running list
  in Drive, `workbook-amendments-part 7.md`. Its item 7 ("The gym-provided lead
  process is out of date") lists "the portal's current status names" as a
  detail to confirm before writing. They are now settled and live: New,
  Allocated, Contacted, Comp. Booked, Attended, Converted, Not interested,
  Unreachable, with the one-line meanings in `STATUS_DEFINITIONS`
  (`src/lib/types.ts`). Today `part7.ts:81` still lists the old spreadsheet
  statuses (Contacted, Interested, Not Interested, Comp. Booked, Converted), and
  the sample table at line 86 uses them. Both need to match the portal in that
  rewrite.
  - **Resolved (18 Nov 2026):** two statuses were added (Said no, Agreed to
    check-in), and Declined and Ended became recorded close reasons instead of
    statuses (`0022`, `docs/spec-item-11-follow-ups.md`). "Not now" is covered
    by Said no plus the permission question.
  - ~~**Overlap to resolve in that thread:**~~ Superseded by the "Resolved" line above. amendments items 10 and 11 (the 2-2-2
    rule and automated follow-ups) propose further statuses: "Said no",
    "Agreed to check-in", "Declined", and an "Ended" close from a 48 hour timer
    on nos. Those would extend the funnel above, so they are a portal change to
    design against the settled list, not just workbook wording. "Not now" is
    already parked under "For later" below for the same reason.
  - **A portal wording fix logged in that list:** item 7 notes that the trainer
    allocation email calls sweep leads cold ("Found on the GymMaster sweep, so
    this is a cold lead"). Sweep leads are now hand-added by the PT Manager
    after a conversation or referral. That copy is in `sendTrainerAllocationEmail`
    in `src/lib/email.ts`. **Fixed** (verified 18 Nov 2026): `ALLOCATION_SOURCE_TEXT`
    now describes a flagged lead as added after a conversation, email or heads-up,
    and "cold" is reserved for the `unverified` type, which is the only cold one.
- **Pipeline stage definitions: now `docs/pipeline-stage-definitions.md`**
  (created 17 Nov 2026). The doc the brief referred to, whose sub-stage table
  listed "Contacted / Interested" and gave the attended sub-stage no status,
  couldn't be found in Drive, and Karl thinks there may never have been one.
  This is the reference from here on. It covers the stages and statuses, the
  rules, what the portal does at each step, lead types, the metrics, and the
  open future sub-stages. Keep it in step with `STATUS_DEFINITIONS`.

**For later: extending the funnel (parked by Karl, 17 Nov 2026).** None of these
are needed now. The core funnel metrics already come out of `status_history`
with no new statuses: contacted within 48 hours, booking rate (Comp. Booked from
Contacted), show rate (Attended from Comp. Booked), conversion rate (Converted
from Attended), and days from lead to conversion. **That dashboard is now built
and live at `/admin/metrics`** (manager-only): the five headline rates as stat
tiles with their denominators shown, a monochrome funnel, a by-lead-type
breakdown, and a cohort date-range filter (presets plus custom from/to, grouping
leads by when they came in). Logic in `src/lib/metrics.ts`, computed from
`status_history` on each load, no new tables. The candidates beyond that:

- **"Not now"**: said not right now, rather than no. This is the workbook's
  2-2-2 follow-up list, and today it gets lumped into Not interested.
- **A reason on Not interested** (price, time, chose elsewhere). This would be
  a field, not a status.
- **What a Converted lead signed up to** (package or value). Also a field.
- **Still training at 3 and 6 months.** That's retention, which is really
  client management rather than lead tracking.

- ~~**Staff development pathway**~~: **DONE, 8 Sep 2026.** Merged (PR #28),
  migrations `0013` and `0014` applied to live, and walked through end to end
  on the live site. Gym staff working towards
  becoming a PT get a login, the full onboarding workbook with saving progress,
  their own compliance documents, self-authored development goals with a
  coaching conversation, and no leads. The manager sees their progress and can
  promote them to trainer in one action.
  - **First person on the pathway: Henry, added 10 Sep 2026** as early access to
    the workbook while the offer is still being finalised with the owners. The
    invite is `docs/staff-development-invite-email.md`, kept as the template for
    the next candidate. It is deliberately separate from
    `docs/pt-login-details-email.md` because a login for a "development pathway"
    reads as the offer landing when it has not been made yet.
  - **Walked through on the live site 8 Sep 2026 and confirmed working.** That
    was the last outstanding step: the RLS had been exercised locally and on
    live, but the server actions had never run. They have now.
  - The walkthrough found two things, both fixed the same day:
    - **A redirect loop that trapped staff in the workbook.** `/admin` sent
      them to `/onboarding`, whose "Back to dashboard" link points at `/admin`,
      which sent them back. The workbook is a separate visual layer with none
      of the dashboard nav, so it dropped them out of the shell holding their
      links. Staff now land on `/admin/development`, inside the shell. **If you
      ever redirect a role somewhere, check the destination carries the nav
      that role needs to get anywhere else.**
    - **"My profile" removed for staff.** The screen drives the public form's
      picker and lead matching, and an inactive roster row is in neither, so
      nothing set there took effect. They get one on promotion.
  - A staff member is a `profiles` row with the new `staff` role pointing at an
    **inactive `trainers` row**. Onboarding progress, documents and Storage all
    key on `my_trainer_id()` rather than on the role, so they work for staff
    with no schema change, and promotion is two writes that carry everything
    across.
  - `0013` also fixed a real latent problem: `leads_select_trainer`,
    `leads_update_trainer` and `status_history_select_trainer` used
    `not is_manager()` to mean "is a trainer", which a third role silently
    breaks. All three now check `my_role() = 'trainer'`.
  - Full detail, including the two decisions Karl made and why, in
    `docs/handoff-staff-development-pathway.md`.
- ~~**Send the PT team the portal profiles briefing**~~: **SENT 19 September
  2026.** The four PTs now know they can edit their own bio, specialties and
  AM/PM availability, that specialties drive which leads get suggested to them,
  that both slots off pauses them when their book is full, and that they can
  reset their own password. `docs/pt-portal-profiles-briefing-email.md` is the
  record of what went out and the template for the next one.
  **The standing job it creates:** nothing tells the manager when a PT pauses.
  If two pause in the same week, leads quietly concentrate on the rest. The
  Trainers screen labels a paused trainer "Paused, not taking new leads", so it
  is a glance during the weekly review rather than anything to build, unless
  pausing turns out to be common, in which case a count on the lead board is the
  next increment.

- **GymMaster integration**: see `docs/handoff-gymmaster-integration.md`.
  **Phase 1 scaffolding already exists unmerged** on
  `claude/gymmaster-phase-1-pull-7yuxuy`.
- ~~**Apple-grade design pass**~~: **DONE.** Merged and deployed from
  `claude/apple-design-pass-ymnm14`. The superseded wordmark trace it carried was
  discarded in favour of the `public/brand/` marks.
- ~~**PT compliance documents with expiry reminders**~~: **DONE and working.**
  Code merged (PR #8) and deployed; migration `0006` applied to live 12 Aug 2026,
  which is what finally made `/admin/compliance` and `/admin/documents` usable.
  Upload, view and delete confirmed against the live Storage bucket. The feature
  had been shipped-but-broken since it merged, purely because the migration was
  never run.
- ~~**Branded HTML notification emails**~~: **DONE.** Merged (PR #4) on
  `claude/handoff-email-notifications-9m67a6`. The plain-text trainer and digest
  emails are now branded HTML with a dashboard link, live in production.
- ~~**Reconcile the live database**~~: **DONE, 12 Aug 2026.** `0006` had never
  been applied to live despite this doc saying so; it is now, verified, and
  `/admin/compliance` and `/admin/documents` work again. The audit query that
  found it lives in `supabase/reconcile/` and should be re-run whenever anyone
  needs to state what is on live.
- ~~**Security hardening**~~: **DONE, 12 Aug 2026.** CSV injection, IP salt and
  digest-cron auth landed earlier (PR #18). The DB half (
  `0009_public_access_hardening.sql`: anon column grants on trainers, the
  `status_history` soft-delete guard, the `trainer_documents` self-verify guard,
  the `submit_form_lead` RPC) is applied, both parts, and verified against live.
  Explicit manager checks and the shared cron auth helper (`src/lib/cron.ts`)
  deployed with it. Findings and rationale in
  `docs/handoff-security-hardening.md`. The old `custom-domain-dns-setup-v45oc6`
  branch stays **parked: do not merge it**; these fixes were re-done fresh.
- ~~**Email notifications**~~: **DONE.** Live and sending from
  `noreply@mail.fitazgym.com`. SPF and DKIM both pass (the earlier SPF typo has
  been corrected).
- ~~**Get the member nurture series sending**~~: **DONE, 1 September 2026.**
  Sending from GymMaster on days 1, 10 and 30 off each member's join date, with
  the unsubscribe handled by GymMaster. `docs/handoff-email-1-go-live.md` is now
  a record rather than a task, apart from its last item: telling the PTs.
- ~~**Self-service auth (forgot-password + change-email)**~~: **DONE. Both
  halves live and verified.** **FORGOT-PASSWORD IS LIVE AND VERIFIED,
  10 Sep 2026.** Merged via PRs #31, #33 and #34. A locked-out
  trainer reset their own password on the live site with no admin involved,
  confirmed in the auth logs (`Login`, then `PUT /user` 200, recovery token spent)
  rather than from a screenshot.
  **Change-email was then exercised on 10 Sep and half-worked, which is the more
  useful result.** Supabase's "Secure email change" is on, so a change is
  confirmed from **both** the old and the new address; the first confirmation
  records one of two and returns no session. Nothing handled that, so the user
  was bounced to sign-in with no message and no hint a second link existed, then
  clicked the spent link and got an "expired" banner that called it a reset link.
  Fixed in **PR #36** (merged 19 Sep 2026): the callback detects the half state
  and says so, the sign-in screen gained a notice channel that outranks the error
  banner, and the Account screen stops promising one email when two are sent.
  **Now closed: the two-link change-email flow has been run end to end since
  that fix, confirmed by Karl on 19 Sep 2026.** Both the old and the new address
  confirm, and the half-confirmed state the callback now handles no longer
  strands anyone. Verified against live the same day: no row in `auth.users`
  carries a non-zero `email_change_confirm_status` or a pending `email_change`,
  so the stale `khoschke+trainer@gmail.com` pending badge from the 10 Sep run is
  gone too. **Self-service auth is done**: forgot-password and change-email
  both live and both verified.
  (Built on `claude/forgot-password-change-email-gl4lca`, which auto-deleted on
  merge. An older `claude/self-service-password-change-3ydtqu` branch used to sit
  in the map above and was a different thing entirely: superseded hardening code,
  not this work. Its PR #21 was closed and the branch deleted on 19 Sep 2026.)
  It took **six separate faults** to get here, each invisible until something was
  measured. The full account, and the technique that found each, is in
  `docs/handoff-auth-self-service.md`. The short version, because every one of
  these will bite again:
  - **A Resend API key cannot be read back after creation.** A suspect key is
    never worth re-typing; mint a fresh one. Four days went to a wrong SMTP
    password that had been reported as working and never tested.
  - **Supabase matches `redirectTo` against the Redirect URLs allowlist as a
    whole string, query string included, and a miss is silent**: the redirect is
    dropped, the Site URL is used instead, and the email still sends, with a link
    to the wrong place. Proven with two emails differing only in that parameter.
  - **Site URL matters well beyond one feature.** It was left on the Supabase
    default `http://localhost:3000` and is the fallback for *every* auth email.
  - **`otp_expired` does not mean the link timed out.** Supabase reports a
    *spent* token that way, and each new recovery email spends the previous one.
  - **Emailed auth links use `{{ .TokenHash }}`, not PKCE.** PKCE needs a code
    verifier cookie in the requesting browser, so it can never work when the
    email is opened on a phone. The two Supabase email templates now point
    straight at `/admin/auth/callback`, which also takes the redirect allowlist
    out of this flow entirely. **Do not revert the templates to
    `{{ .ConfirmationURL }}`.**
  - **Never let middleware touch `/admin/auth/callback`.** `src/proxy.ts` calling
    `getUser()` there cleared the PKCE verifier mid-handshake. It now returns
    before building a Supabase client.
  **How to debug it next time:** read `auth_logs` via the Supabase MCP and check
  whether `POST /token` happened at all. Absent means supabase-js refused locally
  and the token was fine. That single observation cracked it after two wrong
  diagnoses. Following a real emailed link with the Postgres `http` extension and
  reading the `Location` chain is the other tool that paid for itself.
  **How to test it without wasting an afternoon:** send one email, click that one,
  touch nothing else. The emails are byte-identical, Gmail collapses them into one
  thread, and each new request kills the last link. Delete the thread and start
  with exactly one.
  - **Forgot-password**: "Forgot password?" on `/admin/login` →
    `/admin/forgot-password` → emailed link → `/admin/auth/callback` →
    `/admin/reset-password`. (`docs/handoff-forgot-password.md` remains superseded.)
  - **Change-email**: a "change my email" form on `/admin/account`, gated on the
    current password, sending a confirmation link to the new address. (Managers
    can still change anyone's sign-in email immediately from the Staff screen via
    the admin client, no confirmation email needed. That path is unaffected and
    stays as the fallback.)
- ~~**Availability as AM + PM (not "both")**~~: **DONE, and has been for some
  time.** Migration `0004_trainer_am_pm.sql` replaced the old three-way enum
  with independent `available_am` / `available_pm` booleans, the branch merged,
  and the trainer portal and the `0012` pause are both built on top of it. This
  sat in the outstanding list until 19 Sep 2026 purely because nobody struck it
  out. `docs/handoff-availability-am-pm.md` is history, not a task.
- ~~**Custom web address**~~: **DONE.** `pt.fitazgym.com` is live over HTTPS. DNS
  records live at **CrazyDomains (Dreamscape), not Shopify**: fitazgym.com is
  connected to Shopify but its DNS zone is at CrazyDomains, which is where all
  records were added. `docs/handoff-custom-domain.md` is now history, not a task.
- ~~**Editable trainer pages**~~: **DONE and live, merged 8 Sep 2026** (PR #26),
  from `claude/trainer-profiles-self-editable-jqnn96`. A trainer edits their own
  bio, specialties **and AM/PM availability** at `/admin/profile` ("My profile"
  in the nav); the manager's roster editor is untouched and still edits
  everyone. Migrations `0010`-`0012` are **applied to live and verified**: a
  trainer can change only their own row, and only those four columns. Internal
  only, no photo, no Shopify feed, otherwise as scoped. Scope grew twice at
  Karl's request after he tested on the Vercel preview: AM/PM availability
  (`0011`), then **both slots off as a "my book is full" pause** (`0012`) which
  drops them from allocation suggestions and hides them from the public booking
  form, with the manager still able to allocate by hand. Two safeguards on that
  pause: both forms warn live before saving, and a paused trainer carries a
  standing banner on every page until they undo it.
  `docs/handoff-trainer-portal.md` is now a record.

- ~~**Email the PT team about everything built so far**~~: **DONE.** Sent
  12 August 2026, along with the four individual login emails. The record is
  `docs/pt-team-update-email.md` and `docs/pt-login-details-email.md`, kept as
  the template for the next trainer who joins.
- ~~**Brief the PTs on the live nurture flow**~~: **DONE, sent 2 Sep 2026**,
  ahead of the first leads under the new flow reaching their boards.
  `docs/pt-nurture-flow-briefing-email.md` is kept as the record of what went
  out. It explains the three member emails and the day 37 expiry, how leads
  reach a PT now and why the unverified ones arrive around day 11, asks the team
  to keep lead status current because suppression depends on it, and makes each
  PT confirm they can sign in to the portal.
  **How that has held up, checked with Karl on 18 November 2026:** the PTs have
  done a good job of keeping lead status current, so the half that depended on
  asking people nicely is working. The gap is the half nothing was built for,
  below.

### Test harness and CI (built 19 Nov 2026)

Unit tests and CI are in place: see "Working practices" above for what is
covered and how to run it. The September branch
`claude/superpowers-setup-jkjgnn` was used as a specification and rebuilt on
current code, not merged. Karl deleted it on 2 December 2026. Its `verify-live-state` skill was deliberately not
carried over. Component tests for the workbook's client components followed on 2 Dec 2026.

Two faults the tests surfaced, for their own sessions:

- **Fixed here:** the CSV export's header was never quoted, so "Goal, other"
  split into two headings and every column heading after it sat one place to
  the right of its data ("Allocated trainer" over the status, and so on).
- **Fixed 2 Dec 2026:** document expiry counted days in the server's time
  zone (UTC on Vercel). The expiry cron runs at 8am Brisbane, when UTC is
  still the previous day, so every reminder and the expired alert went out a
  day late, and pages rendered before 10am Brisbane showed expiry labels a day
  off. `daysUntilExpiry` now counts from today's Brisbane date
  (`brisbaneToday()` in `src/lib/documents.ts`), and the cron stamps the
  reminder log with the Brisbane date too. **On the first run after deploy**,
  any document that crossed a 60, 30 or 7 day mark during the shift gets its
  reminder straight away (the catch-up in `reminderDecision`), so nothing is
  skipped. Nothing else changes.

### Newly added, not yet scoped

Reminders only. Each gets scoped and built in its own session.

- **Close the loop between a lead status and the member emails. PARKED,
  19 November 2026.** Karl's call, and the reasoning is worth keeping: the gym is
  looking at building its own system and **may move off GymMaster in the near
  future**, so the effort to automate a suppression handoff into a platform they
  are leaving does not pay for itself over the time left. Not a judgement that
  the gap does not matter. **What it costs while parked:** the manual export
  before emails 2 and 3 is the only thing standing between a member who said no
  and an email telling them their session closes in seven days, so if that
  export gets skipped, people get the wrong email. Worth revisiting the moment
  the platform decision firms up, because the same loop has to exist in whatever
  replaces GymMaster, and it is cheaper to design in than to bolt on. The
  original finding follows. The PTs update status
  properly, but a status change on the board does nothing downstream: somebody
  still has to export the board, strip the people who have booked, completed or
  said no, and hand GymMaster a suppression list before each send of emails 2
  and 3. Nothing enforces it and nothing prompts it, so a member can be recorded
  as not interested and still be told their session closes in seven days. Scope
  options rather than assuming the answer: a prompt or a generated list in the
  portal, versus feeding GymMaster directly, which is adjacent to
  `docs/handoff-gymmaster-integration.md`. The reasoning behind the manual
  version is in `docs/emails/README.md`, "Who to leave out of emails 2 and 3".
- ~~**Settle whether the member emails carry an unsubscribe**~~: **settled,
  19 November 2026: they do not.** What replaces it is **put one back**, per the
  member email series section above. Ahead of everything else on the series,
  because it is a compliance matter rather than an improvement, and unlike the
  rest of the GymMaster work it does not get retired by a platform move.
- **Ask GymMaster two questions**, both raised by the unsubscribe finding and
  neither answerable from this repo. Does GymMaster provide an unsubscribe
  merge tag for bulk email, and will it set a `List-Unsubscribe` header? And
  separately, can it send from a `fitazgym.com` address instead of
  `no-reply@gymmasteronline.com`? The second is parked with Danny as of
  19 November 2026, since it affects every gym email he sets up, not just these
  three.

- **PT prospect interview system** in the PT Manager area. STAR method has been
  suggested; approach to be agreed when it is scoped.
- **Ezidebit connected to the PT Manager dashboard via an MCP, reading live.**
  Georgio's request, raised in the rents thread on 3 August 2026. Read only.
- **Two sign-up capture questions: parked, not dropped** (Karl, 21 Sep 2026).
  Both belong to one conversation with Danny and Georgio about what front of
  house asks a new member at sign-up, and neither is worth building or
  requesting before that conversation happens.
  - **"How did you hear about us", captured at sign-up.** Raised in Karl's
    9 September recap to Dylan. This is the member-level source tag the pipeline
    design depends on: without it, conversion rate by source cannot be
    calculated, which is the whole reason for tracking sources.
  - **PT interest at sign-up, asked as a three-way question**: "yes I'd like to
    get started" / "I'd like to know more first" / "not right now", with a yes
    or a maybe walked through the comp session request form at the desk rather
    than sent a link. Designed in full in the 10 September pipeline draft to
    Dylan, including why the link version fails.

  **Why it was held at first:** the tick box sits inside Danny's sign-up
  process, so it is a proposal to the owners rather than something Karl can
  build. Karl held it on 21 September to clear higher-priority work first.

  **DECIDED 26 Oct 2026: the tick box is parked indefinitely, and deliberately.**
  Karl put it to Danny, who is also on the front desk, and Danny was not keen.
  Karl's reasoning, and it is the right way round: front of house cannot see
  what the question is worth, and he cannot show them, because the numbers that
  would prove it do not exist yet. Introducing it now would be process for the
  sake of process, and process nobody believes in quietly stops being used. The
  PT nurture flow is already doing part of the job in the meantime.

  **The trigger for picking it back up:** PT client tagging is live in GymMaster
  and Karl can show front of house conversion by source. At that point he goes
  back with evidence rather than a theory. Do not raise it before then, and do
  not let it disappear: this is a sequencing decision, not a rejection.
  **This makes the GymMaster tagging work a prerequisite, not a nice-to-have.**
  Raise both questions together when the sign-up conversation is next on the
  table.
- **PT client tagging in GymMaster**: in flight, waiting on Danny (21 Sep 2026).
  There is currently no reliable way to tell who is actually training with a PT,
  which blocks every PT metric worth having, including PT clients as a
  percentage of membership.
  **Why membership type cannot answer it:** it fails in both directions. A PT
  membership is for a client a trainer brings in to train under them, and some
  of those members have since stopped training, so they look like PT clients and
  are not. Meanwhile most clients who came through the gym are on Base or
  Ultimate, so they are PT clients and do not look like it.
  **Asked of Danny:** three member tags in GymMaster, which he has confirmed it
  supports: currently training with a PT (yes/no), which trainer, and
  previously trained but no longer does. The third is also the best
  re-engagement list in the gym, so it is kept rather than cleared.
  **Where the truth comes from:** the trainers, not the database. Karl confirms
  the client list with each of the five, front of house enters it. Monthly is
  the opening suggestion; the mechanism is deliberately unsettled until one the
  trainers will actually sustain is found.
  **Not Karl's call:** what happens to members whose membership type no longer
  matches what they do, and what that means for their billing. Danny and
  Georgio decide, and the member hears a decision rather than a question.
  **Baseline:** the day tagging goes in is day zero. There is no history to
  recover, and a retrospective PT-versus-non-PT tenure analysis was deliberately
  dropped rather than built on the unreliable membership type.
- **Development goals and notes for trainers, not only staff** (raised 21 Sep
  2026). The fortnightly PT development session runs with Dylan, Shahd, Henry
  and Michael and has no home in the portal, so every goal set and every
  conversation had lives in Karl's head and in a calendar description.
  **The schema already supports it.** `development_goals` and
  `development_notes` key on `trainer_id`, not on the role, which is why they
  survive a promotion untouched. It is the screens that are gated to staff, not
  the data. So this is a UI and access question rather than a migration.
  **The design rule carries over and matters more here:** a goal belongs to the
  person who set it, and there is no manager write policy on the goal text. A
  self-employed trainer being coached by the PT Manager is exactly the case
  that rule was written for.
  **What must stay out of it:** the portal's development notes are a shared
  record the trainer can read. Karl's own observations about a trainer belong
  in `docs/pt-development-coaching-notes.md`, which is private to him. Do not
  merge the two.
- **Karl's onboarding into Georgio's new gym system**: agreed in principle,
  undated (9 Nov 2026). Georgio wants a long conversation with Karl about AI
  and integrating the gym's systems so its processes run more smoothly. It is
  happening after an operation Georgio is due to have, so there is no date and
  **this is the item on this list most likely to quietly disappear.**
  **How Karl frames it, and the framing matters:** not a negotiation between
  two systems, but his onboarding as PT Manager into a new Fitaz Gym system
  that Georgio is building. He is the stakeholder being brought in, not a rival
  builder. Approach it that way.
  **Context a future session will need:**
  - Georgio is building software of his own. It already covers a group fitness
    and front-of-house timetable, and on 27 Oct 2026 he wrote that "if I was to
    go one stop further it will eventually replace GymMaster".
  - He built Karl a GymMaster MCP in late October to give him better leverage
    over GymMaster data.
  - Karl asked him for three member tags (currently training with a PT, which
    trainer, previously trained but no longer). That request is still open and
    is the prerequisite for every PT metric, including the parked sign-up tick
    box above.
  - Karl's own asks for the timetable, sent 4 Nov: member engagement tracking
    and automated lead follow-up metrics.
  - The PT portal in this repository is the system of record for PT leads. How
    the two fit together has never been discussed.
  **Next step:** find out roughly when the operation is, so the follow-up has
  something to anchor to rather than "down the track".
- **Master PT contract amendments: parked by Karl, 10 Dec 2026.** All four
  changes were agreed in principle and both documents were finalised. The only
  outstanding step is a lawyer review, by Danny's dad or brother, who are both
  lawyers, and then signing. Karl has stopped chasing it.
  **The history, because dates hold up better than recollection:**
  - 6 Aug 2026: four proposed amendments emailed to Georgio and Danny with two
    attachments, the amendments schedule and Henry's pathway agreement. No
    reply for 81 days.
  - 26 Oct: Karl re-raised termination on its own, in plain English, one
    decision attached. That change of method is what broke the deadlock.
  - 27 Oct: Georgio agreed to everything except the term, keeping 12 months as
    the standard with exceptions negotiated per person. Danny agreed the same
    day.
  - 4 and 5 Nov: client ownership, the contractor wording and rent reviews all
    agreed, with Georgio keeping the trainer bio as a requirement. Karl sent
    both finalised documents and three closing questions. Georgio answered all
    three and added that Henry's bond and uniforms are waived to $0, shown with
    the original figure struck through so the concession is acknowledged.
  - 30 Nov: Karl noted the contract needed another pass. Danny was not at the
    stand-up.
  - 10 Dec: parked.
  **Why parked, and this is a judgement not a grievance:** contract changes are
  the owners' decision, not the PT Manager's. Karl raised it on four separate
  occasions across four months, got agreement in principle each time, and it
  has still not reached a lawyer. He is reading that as a priority signal and
  has stopped pushing, which is the right call: continuing to chase spends
  credibility he needs for the things he can actually move.
  **What this does not change:** Henry's Staff Development Pathway agreement
  was signed off separately and does not depend on the master contract. Henry
  also sits in the stand-ups, so he is across the delay himself rather than
  waiting in the dark.
  **The trigger to pick it back up:** an owner raises it, or Henry's agreement
  needs executing. Do not chase it before then, and do not treat the silence as
  something to solve.
