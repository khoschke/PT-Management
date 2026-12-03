# Fitaz Gym member email series

**Status: live since 1 September 2026, and sending with no unsubscribe of any
kind.** Settled on 19 November 2026 from three delivered test sends and their
raw headers, so this is checked rather than assumed. There is **no unsubscribe
link in the footer** of any of the three, and **no `List-Unsubscribe` header**
either: searching the raw source finds the phrase only twice, both inside
SMTP2GO's DKIM signed-header list, which names headers it would sign if they
were there. They are not there. See the merge tags section below.

**These templates were pasted into GymMaster on 19 November 2026**, by Karl,
and **verified against three delivered test sends the same day.** What the
delivered HTML confirms: the masthead is
`pt.fitazgym.com/brand/fitaz-gym-logo-official.png` at 230x30, so the borrowed
host is gone; both buttons survived as `<table align="center">` with the
padding on a `<td bgcolor>`, which is the exact thing that broke in August; the
"Takes about two minutes" caption kept its centring; and the copy and subject
lines are the reconciled ones, typo included. Email 3's subject was changed to
"Karl, Last Week to Claim Your Session" at the same time.

**Consultation only, from 3 December 2026 (PR #77). NOT YET PASTED INTO
GYMMASTER.** Karl's call: the complimentary offer is a PT consultation (a
chat), not a consultation plus a starter session, so every member-facing line
that promised a starter session, a "real" or "full" session, or a "first
session" now says consultation. Emails 1 and 3 change their headline, title and
body; email 2 changes body copy and its preheader; all three change the footer.
Until Karl pastes these in and confirms, the live emails still promise a
starter session. Once he confirms, update this paragraph to say so and when.

**The preheader is live too, as of the 05:05 re-paste**, with its
`display:none` intact in the delivered HTML, so it feeds the inbox preview and
stays out of the body. The method that works is below.

**These files were reconciled to what GymMaster actually sends on 19 November
2026.** Karl and Danny had rewritten copy inside GymMaster, so for a while the
live emails and these templates were different emails. The templates now carry
the live wording, which matters more than it sounds: anyone who had pasted
these in would have silently reverted their edits. **If the copy is edited in
GymMaster again, reconcile it back here**, or this file goes back to describing
an email nobody receives.
 All three are sending from GymMaster off
the member's own join date, and the unsubscribe is handled by GymMaster rather
than by anything in these templates. What follows is written as a build note in
places; read it as the record of how the series was put together and why, with
the send checklist at the end now a live-send checklist rather than a pre-launch
one.

Member-facing lifecycle emails, separate from the two internal ops emails in
`src/lib/email.ts` (trainer allocation, manager daily digest). Those tell staff
what to do. These talk to members.

| # | Email | Sent | Angle | Status |
|---|-------|------|-------|--------|
| 1 | `01-welcome-nurture` | Day 1 | You already own a session | Built |
| 2 | `02-plan-not-motivation` | Day 10 | The plan runs out, not the motivation | Built |
| 3 | `03-last-call` | Day 30 | It closes in seven days | Built |

Three emails, one CTA between them: complete the `/pt-session` form. The
complimentary session **expires on day 37**, seven days after email 3 lands.

## Why three, and why these three

The count is not the point. **Each email needs its own reason to exist.** Three
variations of "did you see our last email" is spam; three different angles on
the same offer is a sequence. So:

- **Day 1** sells nothing. It tells a brand new member they already own
  something and explains how to claim it, while motivation and permission are
  both at their peak.
- **Day 10** does not mention the offer until the fourth sentence. By now the
  member has either been in a few times and is cycling the same three machines,
  or has already missed a few days. The email leads with that problem and
  arrives at the session as the fix, so it reads as useful rather than as a
  chase.
- **Day 30** is the deadline, and it is the shortest of the three on purpose.
  Deadline emails dilute when padded. It states the date, restates the offer
  once for anyone who never opened the first two, and gives a clean way out.

**Do not add a fourth.** Past three, on a young sending domain, you are training
members to ignore gym email and teaching filters to bin it.

## The expiry is what makes email 3 work

Without a real deadline, email 3 has nothing to say: "it is still available" is
not a reason to open anything, and an offer with no end has no urgency ever.

The window is deliberately short and late: **the session expires seven days
after email 3**, on day 37. A 60 day expiry announced on day 30 would be
forgotten by day 45. Seven days is close enough to act on.

**The deadline must be real.** If somebody replies on day 40 and gets the
session anyway, the mechanism is spent for every member they talk to. The one
sanctioned exception is in the copy itself: email 3 offers to hold it for anyone
who replies before the date, which converts the pressure into a conversation
rather than a lost lead.

It also has to be true from the start, which is why **email 2 states the expiry
as a plain fact** in its closing panel. A deadline that appears from nowhere on
day 30 reads as invented, and the sceptical members are exactly the ones you are
still trying to convert.

## How this runs alongside the PT contact list

The emails are automated in GymMaster off the member's own join date, so the
day 1, 10 and 30 timings are exact per member rather than batched. The PT
outreach runs alongside it, but **deliberately behind it**:

| Day | What happens |
|-----|--------------|
| 1 | Email 1 |
| 10 | Email 2 |
| ~11 | Anyone who has not responded goes to the PTs as an unverified lead |
| 30 | Email 3 |
| 37 | The session expires |

**Why the PTs come after email 2 rather than before email 1.** The emails do the
easy conversions on their own, and the people who convert that way arrive as
warm leads carrying their goals, their time preference and their trainer
preference, which is what makes the allocation deliberate instead of arbitrary.
The PTs then spend their calls only on people who actually need a call. Handing
the whole list over on day one means ringing people who would happily have
filled in a form, and it contradicts the email, which promises the member gets
matched to a trainer on purpose.

**Before handing the list over**, remove anyone who has already responded. That
is the members now on the lead board with `Source = form`.

## Who to leave out of emails 2 and 3

Anyone who has already dealt with it. The lead board is the source of truth, and
**Export CSV** on the board gives you both the status and the email address.

**Before email 2:** drop `Source = form`. They have responded.

**Before email 3:** drop `Source = form`, plus anyone whose status is **Booked**,
**Completed** or **Not interested**. By day 30 the PTs have worked the list, so
this is the send where it matters. "Not interested" especially: somebody who
told a trainer no on the phone and then gets "your session closes in seven days"
is how you earn a spam complaint.

**Keep "Unreachable" in.** A PT could not get them on the phone, which makes them
exactly who email is for. Probably the highest value segment in the sequence.

**Email 3 is written to survive reaching the wrong person.** It never asserts
that the member has not claimed their session: it states the deadline as a fact
about the offer and puts the only conditional on the action, "if you have not
used yours yet". Its closing block then covers both cases out loud, someone who
already had their session and someone who never wanted one. So a suppression
miss is mildly redundant rather than plainly wrong.

That is a safety net, not a reason to skip the export. An email that reads as
though nobody checked still costs you, it just costs less.

Doing this properly is also what lets emails 2 and 3 be written straight. Without
it the copy would have to hedge every sentence with "in case you have not
already", which weakens it for the people who have *not* booked, who are the only
audience it is for. Both emails carry a single "already booked in? ignore this
one" line as a safety net, but that line is not a substitute for the export.

**Before email 3, also drop anyone who did not open 1 or 2.** Sending a third
email to people who have opened nothing is what gets a new sending domain
filtered. Three emails to 60% of the list beats three to 100% and landing the
whole gym in spam.

## Files

Each email has an HTML part and a plain text part. **Send both.** A multipart
message measurably improves inbox placement, and some members read in clients
that prefer text.

- `01-welcome-nurture.html` / `.txt`
- `02-plan-not-motivation.html` / `.txt`
- `03-last-call.html` / `.txt`

**These carry their own header and footer.** The club template is not being
used: it brought a stylesheet that fought the templates at every turn, and
without it everything renders as designed. The masthead is the official logo
served from `pt.fitazgym.com`, and the footer carries the socials, the address,
the permission line and the unsubscribe.

**Superseded paragraph, kept for context:** GymMaster's club template supplies the header
and footer, so the templates carry no wordmark, no address, no social icons and
no unsubscribe link. They open on the eyebrow line and close on Karl's sign off.
All three share the same dark mode rules and button code, lifted from email 1
rather than rewritten, so the series cannot drift.

---

# Email 1: the 24 hour welcome nurture

## The job it does

A member who just joined is an **unverified lead**. The gym has their details
but they have not opted in to the PT offer, so nobody can legitimately work
them. The moment they submit `/pt-session` they land on the board as
`lead_source = "form"`, which `src/lib/email.ts` already describes to the
trainer as *"filled in the form themselves, so this is a warm lead"*, and the
48 hour first-contact clock starts.

So this email has exactly one job: **get the click that produces a form
submission.** Everything in it either drives that click or removes a reason not
to. There is no secondary ask and no newsletter sign up. The only other link is
the trainer page, and it sits below the closing call to action where it cannot
pull anyone out of the flow before they have had both chances to click. One
email, one action, asked twice.

## Why 24 hours is the right moment

Day one is peak motivation and peak permission. They have just spent money on
a decision they feel good about, and they have not yet had the first week where
life gets in the way. Waiting until day three or day seven means competing with
buyer's remorse instead of riding the honeymoon.

## The strategic moves in the copy

**Reframe from offer to entitlement.** The email never sells a PT session. It
tells them they already own one. *"A complimentary PT consultation is
included with your membership"* and *"The consultation is already yours. This
just tells us who to send."* Claiming something you own is a far lower bar than accepting
something you are being offered, and it sidesteps the reflex that any free
fitness thing is a hook.

**Name the objection before they do.** The reason complimentary PT sessions go
unclaimed is almost never price. It is the fear of a hard sell and the fear of
looking unfit in front of a professional. The panel headed *"It is not a sales
pitch"* says both out loud and gives explicit permission to take the session
and never book another. Counterintuitively, removing the pressure is what makes
people take it.

**Unbroken scent trail.** The button says **"Get me booked in"**, which is
word for word the submit button on `/pt-session`. Click and landing page speak
the same language, so the page feels like the continuation of the email rather
than a new thing to evaluate.

**Pre-commit before the click.** The goal pills are the real options from
`src/lib/goals.ts`, shown before they click. Choosing mentally in the inbox
means the form is already half answered when it loads, and the page reads as
familiar rather than as a wall of fields.

**Reduce uncertainty, not just friction.** The three-step block makes the whole
process visible up front: what they fill in, that a human reads it, and that
somebody rings them inside 48 hours at the time of day they nominated. Every
step is a promise the system in this repo actually keeps.

**Five real names.** Dylan, Julie, Shahd, Karl and Michael, plus a link to the
trainer page on the main site. Real names carry more trust per byte than any
stock photo, and they cost nothing when images are blocked.

**A reply invitation.** *"Hit reply and tell us what is holding you back."*
Replies are the single strongest warm signal a member can send short of the
form itself, they give the gym the objection in the member's own words, and
they build sending reputation on the domain as a side effect.

## One email, both audiences

It goes to Fitness Passport and standard members together, so it is written to
be true for both, with one clearly marked block that answers the only question
a Passport member has that a standard member does not: *does this actually
apply to me, or is it just for full price members?* Left unanswered, that doubt
silently kills the click. Answering it costs standard members three lines they
can skip.

If you later want true variants, that block is the only thing that changes.
Replace it with your ESP's conditional, for example:

```
{% if membership_type == "fitness_passport" %} ...Passport block... {% endif %}
```

Do not split the whole email. The rest of the argument is identical for both,
and two templates means two things to keep in sync.

## Subject lines

**These live in GymMaster, not in these files.** What follows is the record of
what is set there, rewritten by Karl and Danny in November 2026. All three now
open on the member's first name and use title case, which is a change of voice
from the originals and a deliberate one.

| | Live subject | Was |
|---|---|---|
| Email 1 | **{58:Member First Name}, Your First Session is on us!** | {58:Member First Name}, your first session is on us |
| Email 2 | **{58:Member First Name}, Motivation is not the Problem** | Most people run out of plan, not motivation |
| Email 3 | **{58:Member First Name}, Last Week to Claim Your Session** | Your complimentary session closes in seven days |

**Proposed with the consultation-only change (3 December 2026), not yet
live:** Email 1 **{58:Member First Name}, Your PT Consultation is on us!** and
Email 3 **{58:Member First Name}, Last Week to Claim Your Consultation**, so the
subject matches the new headline. Email 2's subject does not mention a session
and stays. Once Karl sets them, move them into the table above.

**Email 3's subject needs changing in GymMaster.** It currently reads
"Still Time to Grab Your Free Session". Karl's call on 19 November 2026 was to
get the word "free" out of the emails and the subject lines, so the row above is
what it should say, not what it says today. Anything that keeps the deadline and
drops "free" works; this one keeps their new voice and says the same thing.

**Why "free" is out**, since it will be tempting to put back: the body copy
never says free either. The session is framed as something the member already
owns, because a free fitness offer invites the question of what the catch is,
and the answer a member assumes is a hard sell. "Included with your membership"
does the same job without triggering it. This is the reasoning behind the
entitlement framing described further up this file.

Do not use anything for email 2 that reads as a reminder about email 1. The
whole point of that one is that it opens on a different subject.

For email 3, a named date would be harder to defer than a relative one, but
GymMaster cannot do the date arithmetic, so "seven days" in the body is what we
have. It stays true because the email only ever fires on day 30.

Send from a person, not a department: `Karl at Fitaz Gym`. Set `Reply-To` to a
monitored inbox, because the email explicitly invites replies.

**Preheader** (already in the file, edit it there):
*Two minutes to claim it. Tell us your goals and we will match you with the
right trainer.* It adds information rather than repeating the subject, which is
what the preheader slot is for.

## House rules for this series

Two conventions that apply to every email here, not just this one:

**The brand is always "Fitaz Gym", never "Fitaz" on its own.** That includes
mid-sentence copy, the sign off and the footer. The only exceptions are the
wordmark itself, where FITAZ and the GYM chip are separate design elements,
and the social profile addresses, which are fixed by the platforms.

**Every link opens in a new tab.** All seven anchors carry
`target="_blank"`, and both Outlook VML buttons carry it too, so the
behaviour is the same in Outlook as everywhere else. In a webmail client the
member keeps their inbox open behind the tab, which matters here: someone who
loses the email to navigate away is a member who cannot get back to the button
if they abandon the form halfway.

They also carry `rel="noopener"`, which stops the opened page from reaching
back into the referring window. Deliberately **not** `noreferrer`: that would
strip the referrer header and make email traffic show up in analytics as
direct, which quietly breaks attribution for the campaign.

## Merge tags

The files carry **GymMaster's own merge syntax**, so they import as-is. There
is exactly one tag.

| Tag | Value | Notes |
|-----|-------|-------|
| `{58:Member First Name}` | Member's first name | Set a fallback of "there". A blank name renders "Welcome to Fitaz Gym, ." |

**There is no expiry date tag, deliberately.** The templates used to carry
`{{expiry_date}}`, a per-member date 37 days after joining. GymMaster cannot do
that arithmetic, so the copy states the deadline in relative terms instead:
"closes in seven days" in email 3, and "will not stay open forever" in email 2.

That costs the specificity of a named date, which would have been the stronger
deadline, and buys back something worth having: nothing to compute, nothing to
get wrong, and no risk of telling a member their session expired when it had
not. It stays true because email 3 only ever fires on day 30, exactly seven days
out. **If you change the send day, change the copy**, in the headline, the lead
paragraph and the sign off in email 3, and in the closing block of email 2.

**There is no unsubscribe link in the footer, and that is now correct.** One was
there, pointing at a `{{unsubscribe_url}}` placeholder, and it was removed on
19 August 2026 because a visible link that goes nowhere is worse than none while
testing.

**GymMaster was understood to supply the unsubscribe** as of 1 September 2026,
which is what unblocked the send, so the templates deliberately carry none:
two unsubscribe links pointing at different places is worse than one, and the
one that does not write to GymMaster's suppression list is the one that keeps
sending them email.

**That understanding was wrong, and it is now settled the other way.** Karl
sent all three to himself on 19 November 2026 and checked the raw source. There
is no unsubscribe link in any footer and no `List-Unsubscribe` header. The
series has therefore been sending marketing mail to members since 1 September
with no way out at all.

**So the decision above is reversed: an unsubscribe has to go back into these
templates.** Two separate things are missing and only one of them can be fixed
here.

1. **A visible link in the footer.** Ours to put back, and it needs somewhere
   to point. GymMaster's own unsubscribe merge tag is the right target if one
   exists; nobody has found it yet, and GymMaster support is the fastest route
   to an answer. A `mailto:` to a monitored inbox is the fallback, and it is
   only honest if somebody actually actions what arrives.
2. **The `List-Unsubscribe` header.** Not ours at all. It is a header, not
   markup, so no template can carry it, and GymMaster has to set it. This is
   the one Gmail and Yahoo expect from bulk senders, and its absence is why a
   member who wants out has nothing to click except Report spam.

**This is a GymMaster dependency, not a solved problem in the markup.** If these
templates are ever sent from anywhere else, the unsubscribe and the
`List-Unsubscribe` header both have to come from that platform, or go back into
the footer, before a single send.

## The call to action link

Both buttons point at the live custom domain, hardcoded rather than merged in:

```
https://pt.fitazgym.com/pt-session
```

It appears **four times** in the HTML, because each button is written twice: a
VML `roundrect` for Outlook and a styled anchor for everything else. It appears
twice more in the text part. Change it in all six places or the two clients
will disagree about where the button goes.

If you add campaign tracking, put the same query string on every one of those
six, otherwise the hero button and the closing button report as separate
campaigns and the real click through rate looks about half what it is. For
example:

```
https://pt.fitazgym.com/pt-session?utm_source=email&utm_medium=lifecycle&utm_campaign=welcome-24h
```

Sanity check before any send: `grep -c 'pt.fitazgym.com/pt-session'` should
return **4 in each HTML and 2 in each text part**, for all three emails. Each
email asks twice, and each HTML button is written twice (VML plus anchor), so
the numbers are the same across the series.

## No header or footer, on purpose

**The templates carry both again**, as of 19 August 2026, because the club
template is not being used. What follows describes the arrangement while it
was, and is kept because the reasoning still applies if anyone turns it back on.

GymMaster's club template already supplies a
header and footer to every email it sends, so anything of ours would have
duplicated it: two wordmarks, two addresses, two unsubscribe links.

So these files open straight on the eyebrow line and close on the sign off.
Removed from all three: the FITAZ GYM wordmark and the rule under it, and the
whole dark footer block with its social icons, gym address, permission line and
unsubscribe links.

**Verify these are in GymMaster's footer before sending anything.** They were
ours and are now not:

- **An unsubscribe link, and a `List-Unsubscribe` header.** Not optional on a
  member facing send. If the club template does not carry one, it has to go back
  into the templates before a single email goes out.
- **The gym's postal address.** Required for anti-spam compliance.
- **A permission line** saying why the member is receiving it.

`public/email/icon-facebook.png` and `icon-instagram.png` are no longer
referenced by any template. They are left in place rather than deleted, since
they are small and may be wanted if these ever have to stand alone again. The
full-chrome versions are in git history if that day comes.

## Build notes

Things in the file that are deliberate, so nobody "tidies" them away:

- **No images at all.** Everything is live text, so the email renders
  identically whether or not images are blocked, which is how a good share of
  first sends land. It also keeps the message small, which helps Gmail clipping.
- **Deliberate dark mode, not inherited.** The brand is black on white, which
  is exactly what Gmail and Apple Mail invert worst: the black pill button
  turns invisible against an auto-darkened card. The `@media (prefers-color-scheme: dark)`
  and `[data-ogsc]` blocks flip it on purpose instead, to a near black canvas
  with white type and a white pill. Still monochrome, still on brand.
- **Bulletproof buttons.** Both CTAs are VML `roundrect` for Outlook and a
  padded anchor everywhere else, so they render as a filled pill in every
  client rather than a bare blue link.
- **Outlook fallback for the goal pills.** `display:inline-block` pills are
  wrapped in a downlevel-revealed conditional, with a plain interpunct
  separated line served to Outlook, which does not handle inline-block padding
  reliably.
- **600px, single column, 24px side padding under 600px.** Buttons go full
  width on mobile so the tap target clears 44px.
- **Palette matched to `src/app/globals.css`**, so the email and the landing
  page are visibly the same product: `#f5f5f7` canvas, `#ffffff` surface,
  `#1d1d1f` foreground, `#6e6e73` secondary, `#e8e8ed` fill.
- **Australian English, and no em dashes anywhere,** per the house style in
  `docs/handoff-apple-design-pass.md`.

## Sending it

Two routes, depending on how much of this the gym wants to own.

**Via the existing Resend setup.** `src/lib/email.ts` already has a Resend
client, and Resend takes `html` and `text` directly. This email is a real
member-facing send though, so it needs three things the internal ops emails do
not: an unsubscribe link and `List-Unsubscribe` header, a suppression list, and
a trigger 24 hours after signup rather than on an app event. There is no signup
timestamp feed in this repo yet, so the trigger has to come from GymMaster (see
`docs/handoff-gymmaster-integration.md`) or from a manual weekly send.

**Via an ESP or Postcards export.** Paste the HTML into the campaign, map the
merge tags, and let the platform handle unsubscribe, suppression and the 24
hour delay. This is the lower risk option while the sending domain is still
being sorted.

Either way it is blocked on the same dependency as everything else email in
this project: a verified sending domain on `fitazgym.com`. See
`docs/handoff-email-notifications.md`. Do not send member-facing volume from
the `onboarding@resend.dev` test sender.

**Credentials never go in this repo.** API keys for Postcards, Resend or any
ESP belong in Vercel environment variables, the same as
`RESEND_API_KEY`. If a key has been pasted into a chat or a doc, rotate it.

## Rebuilding this in Postcards

Postcards was not reachable from the build environment, so this was authored as
hand written HTML rather than exported from the project at
`designmodo.com/postcards/app/project/acc01e58`. To recreate it there block by
block:

| Postcards block | Settings |
|---|---|
| Header / logo | Text block, not an image, centred. `FITAZ` at 30px, weight 300, letter spacing 6px, `#1d1d1f`. `GYM` at 13px, weight 700, letter spacing 1.5px, white on a `#1d1d1f` chip, 4px radius. 36px top padding, then a 1px `#e0e0e5` separator 22px below. |
| Hero | Eyebrow "INCLUDED WITH YOUR MEMBERSHIP", 12px, weight 700, letter spacing 1.6px, `#6e6e73`. Heading 44px desktop and 34px mobile, weight 600, letter spacing -1.2px, line height 48px. Body 18px on 29px, `#6e6e73`. |
| Button | Full width on mobile. Background `#1d1d1f`, white text, 17px weight 600, padding 19px by 40px, radius 999px. Caption underneath at 14px `#6e6e73`. |
| Divider | 1px, `#e0e0e5`, full content width. |
| Three steps | List block, 28px circular number badge in `#1d1d1f` with white numerals, title 17px weight 600, body 16px on 25px `#6e6e73`, 24px between items. |
| Callout | White card, 16px radius, 28px padding, on the `#f5f5f7` canvas. |
| Goal pills | Tag or badge block, `#e8e8ed` fill, `#1d1d1f` text, 14px weight 500, padding 11px by 16px, radius 999px, 8px gap. |
| Passport note | Quote block, 3px left rule in `#1d1d1f`, 18px left padding. |
| Closing panel | White card, 20px radius, centred, heading 24px weight 600, then the same button. |
| Header and footer | **Ours.** Logo masthead, and a footer with socials, address, permission line and unsubscribe. |

Set the template background to `#f5f5f7`, content width 600px, and the global
font stack to `'Helvetica Neue', Helvetica, Arial, sans-serif`. Turn dark mode
on and set the dark palette to canvas `#000000`, surface `#161618`, fill
`#232326`, text `#f5f5f7`, secondary `#a1a1a6`, and an inverted button of
`#f5f5f7` with `#1d1d1f` text.

## Why alignment breaks inside GymMaster, and the rule that prevents it

GymMaster pastes our HTML inside its club template, and that template brings
its own stylesheet. **Any CSS rule it carries beats `align=` and `valign=`**,
because presentational attributes map to the very bottom of the cascade. So a
club template with nothing more exotic than

```css
td { text-align: left; vertical-align: middle; line-height: 1.6; }
p  { text-align: left; }
```

is enough to push every digit to the bottom left of its numbered disc, drop the
discs to the middle of their row instead of level with the heading, and shove
the line under the first button hard left. That is exactly what Karl
photographed on 18 August 2026, and it was reproduced here by wrapping the
template in those four rules.

Inline `style` beats an ordinary rule, so the first fix was:

> Anything whose position matters states it **inline as well as** in the
> attribute. Keep `align="center"` and `valign="top"` for the old Outlook
> renderers that only understand attributes, and add `text-align:center` and
> `vertical-align:top` to the `style` for everything else.

That is still worth doing, and it is **not enough**. On 19 August 2026 GymMaster
rendered three paragraphs hard left that each carried an inline
`text-align:center`. Only `!important` in a host stylesheet can do that, so the
club template has something on the order of `p { text-align: left !important }`.

**The rule that actually holds: centred text must not be a `<p>`.**

A rule targeting `p` cannot reach a `<td>`. So `make-cms-safe.py` rewrites every
centred paragraph into a shrink-to-fit table, centred with `align="center"` and
`margin:auto`, with the typography moved onto the cell and the paragraph's
margin becoming the cell's padding. That gives three independent mechanisms:

1. `align="center"` on the table, an attribute,
2. `margin-left:auto; margin-right:auto` inline on the table,
3. `text-align:center` inline on the cell.

The first two position the table by **margin**, not by text alignment, so no
`text-align` rule at any weight can move them. The block survives losing any two
of the three.

`host-template-test.py` renders a template inside those hostile rules so this
shows up here rather than in a member's inbox:

```
python3 host-template-test.py cms-safe/01-welcome-nurture.html out.png
```

Check the numbered discs and the line under the first button. If they hold
under that, they will hold in the club template.

One thing the cascade cannot save: **a table is block level**, so a parent
cell's `text-align` will never centre it. Button tables need `align="center"`
on the table itself. `make-cms-safe.py` sets that by walking `<td>` depth to
find the genuinely enclosing cell.

That same property is what makes the table trick above work. Being immune to
`text-align` is a problem when you want a table centred and a feature when a
host stylesheet is forcing everything left.

## Where the images come from

| URL | Live? |
|---|---|
| `pt.fitazgym.com/brand/fitaz-gym-logo-official.png` | **Yes.** The masthead logo, ours since 19 November 2026 |
| `pt.fitazgym.com/email/icon-facebook.png` | **Yes.** Already on the deployed branch |
| `pt.fitazgym.com/email/icon-instagram.png` | **Yes.** Already on the deployed branch |

**Every image is now on our own host.** The masthead spent August to November on
Designmodo's CDN, a stopgap taken because our own copy only existed on the
unmerged email branch and 404d inside GymMaster. The branch deployed, so the
borrowed host is gone and nothing in these templates depends on a third party's
Postcards project staying where it is.

**The masthead is the official mark**, `fitaz-gym-logo-official.png`, the real
artwork rather than a trace of it. It briefly pointed at
`fitaz-gym-logo-email.png`, a looser-tracked lockup built for inbox legibility,
and that file was a Liberation Sans trace made before the real artwork existed.
It read as visibly wrong, mostly in the gap between the wordmark and the chip.
Karl's call on 19 November 2026 was to use the real mark here and delete the
traces, which are gone from the repo. The argument for the email lockup was that
the official mark would close up at 30px. It does not.

**The box is 230x30, and a change of file is a change of box.** The official
raster is 1924x251, cropped to the ink, so 230x30 is its own ratio and lands the
mark 30px tall. The old 240x60 existed only because the file behind it then was
a 2000x500 canvas half full of transparent padding. Measure whatever file you
point at rather than reusing numbers from this file.

**Dark mode gets a white plate rather than a reversed logo**, because a black
mark on the near black canvas would vanish. `public/email/fitaz-gym-logo-white.png`
is the reversed official lockup if a swapped image is ever wanted instead. Note
though that **the plate only exists in these templates**: the CMS-safe variants
carry no `<style>` block at all, so no dark mode rule of any kind, plate or image
swap, survives into a GymMaster send. Any dark mode fix for GymMaster has to work
with no stylesheet.

## The preheader, and the one way to paste it that works

**Settled on 19 November 2026, after getting it wrong twice in a morning.**

Each template opens with a hidden `<div>` carrying the preview line an inbox
shows beside the subject. **GymMaster's visual editor does not honour
`display:none`**, so the moment you switch code view off, that line appears as
stray text at the top of the email and looks exactly like a paste gone wrong.
It is not: a real inbox hides it. Deleting it on sight is the reasonable
reaction and is what happened on the first paste, which is why the first set of
test sends had no preview line.

**What works, confirmed in the delivered HTML:**

> Paste in code view, save from code view, and **never switch the editor to
> preview**. The block survives with its `display:none` intact.

Switching to preview is the step that breaks it, not the paste and not
GymMaster's sanitiser. The templates carry this warning in a comment directly
above the block, because code view is where the next person meets it.

**Check it in a real inbox afterwards, both halves:** the grey preview line
beside the subject in the list view, and that the text is **not** at the top of
the opened email. If it is visible in the body, take it out. A stray line there
is worse than no preview line.

## Two things GymMaster adds on the way out

Neither is a problem, both are worth knowing before someone treats them as a
fault.

**Every link is rewritten to a `track.smtp2go.net` redirect**, and an invisible
open-tracking pixel is appended. That is GymMaster's click and open tracking, so
the numbers in its reporting are real. It also means the `?utm_` advice further
up this file is redundant unless you want the data in Google Analytics as well.

**The pasted `<head>` comes through, and its `<title>` lands in the plain text
part.** The 05:05 paste included the whole document rather than the body, so
the delivered HTML carries a nested `<html><head>` with our metas and title.
Mail clients ignore it and the email renders correctly, but GymMaster's
generated plain-text alternative now opens with the title string, "Your first
session closes in seven days", before the preheader. Harmless, and only seen by
someone reading the text part. **On the next paste, start from `<body>`** and
it goes away. Not worth a paste of its own.

**`rel="noopener"` comes back as `rel="noopener noreferrer"`.** This file
explains further up why `noreferrer` was deliberately left off: it strips the
referrer and makes email traffic show as direct. That decision is now moot.
GymMaster adds it anyway, and the tracking redirect above would have obscured
the referrer regardless. Do not spend time trying to restore it.

## The send checklist

Written before the first send and kept, because most of it applies to every send
rather than just the first. **The series is live**, so anything here that is
still unticked is a live risk, not a launch task.

- [ ] Render test across Gmail web, Gmail app, Apple Mail, Outlook desktop and
      Outlook.com, in both light and dark mode.
- [ ] **Read the preview text in the inbox list**, not just the open email.
      There is currently no preheader, deliberately, see the section above. If
      one is ever restored, this is the only place it can be checked.
- [ ] **Confirm an unsubscribe link exists at all.** Reopened 18 November 2026,
      see the merge tags section above. Open a delivered email 1, read the
      footer, and check the raw source for a `List-Unsubscribe` header. This was
      ticked on 1 September on an assumption that has since been withdrawn, so
      it is the first thing to settle, ahead of the end-to-end test below.
- [x] **Point the logo back at `pt.fitazgym.com`.** Done 19 November 2026, at
      the official mark with the box resized to 230x30 to match it. See the
      table above. The reversed logo for dark mode did not come with it, because
      no dark mode rule survives the CMS-safe conversion.
- [ ] **Confirm a `List-Unsubscribe` header is set.** That is a header, not
      markup, so it cannot come from the template. GymMaster has to add it.
- [ ] Confirm the logo and the two social icons load from `pt.fitazgym.com`,
      and that the email still reads correctly with images blocked. All three
      carry alt text, so it should.
- [ ] Check with images blocked. Nothing should change, since there are none.
- [ ] Confirm the total HTML is under 102KB so Gmail does not clip the closing
      CTA.
- [ ] Send a live seed test to a real inbox and click both buttons.
- [ ] Confirm `{58:Member First Name}` has a fallback and test a record with no name.
- [ ] Confirm GymMaster's unsubscribe works end to end and writes to the
      suppression list, so an unsubscribe on email 1 actually stops 2 and 3.
- [ ] Confirm `Reply-To` reaches a monitored inbox, because the copy invites replies.
- [ ] Confirm SPF, DKIM and DMARC pass on `fitazgym.com`.

## What to measure

Click through to `/pt-session` is the vanity number. The number that matters is
**form submissions attributed to this send**, because that is the unverified to
warm conversion the email exists to produce. Watch it against the leads the gym
gets with no email at all, and watch reply volume separately, since replies are
warm leads that never touch the form.
