# Amendments applied to the .docx masters in the 13 Dec 2026 rebuild, by part.
# Read by rebuild.py. Straight apostrophes become curly ones automatically.
#
# Ops (prefix the op with "M:" for the Cheat Sheet only, "W:" for the PT Workbook only):
#   ("R", old, new[, expected_count])        replace text inside runs
#   ("AFTER"|"BEFORE", anchor, template, [paragraphs])
#        new paragraphs cloned from the template paragraph's style; **bold** allowed,
#        a leading "- " makes a ListBullet item
#   ("ACT", "before"|"after", anchor, template_activity, prompt)  activity + answer lines
#   ("NOTE", "before"|"after", anchor, template_box, text)        manager note box
#
# Item numbers are from docs/workbook-amendments.md. Part 7 starts from the
# "(updated 18 Nov 2026)" copies, so only what changed after them is here.

TITLE = ("R", "Fitaz Gym Personal Trainer Onboarding", "Fitaz Gym Personal Trainer Workbook", 1)  # item 9

SPECS[1] = [
    TITLE,
    # item 30
    ("M:R", "These seven get revisited in the Part 10 wrap-up.",
     "These seven get revisited in Part 10, ‘Review and Ongoing Development’, where the PT rates themselves one to five on each."),
]

SPECS[2] = [TITLE]
SPECS[3] = [TITLE]
SPECS[4] = [TITLE]
SPECS[5] = [TITLE]

SPECS[6] = [
    TITLE,
    # item 2
    ("AFTER", "Start with one avatar. You can add more later.", "Start with one avatar. You can add more later.", [
        "Your avatar won't describe every client you'll work with. People vary too much for that. It's the one person you picture when you write, so your message lands with someone real.",
    ]),
    # item 14.1 names
    ("M:R", "Taylor's avatar: Mel, 34", "Taylor's avatar: Isabel, 34", 1),
    ("M:R", "How Taylor serves Mel:", "How Taylor serves Isabel:", 1),
    ("M:R", "Hi Mel, it has been great", "Hi Raj, it has been great", 1),
    # items 8, 28 and 29
    ("AFTER", "Set a baseline this month, pick a realistic target", "Set a baseline this month, pick a realistic target", [
        "For where your leads came from, use your PT portal. When you find someone yourself, add them with **Add my own lead** and pick where you found them: the gym floor, a referral, social media, or something else. They sit on your lead board next to the leads the gym gives you, so over time you can see which channels actually bring people in.",
        "Your **My numbers** tab in the portal does the counting for you: how many of your leads you contacted within 48 hours, booked, saw at their session and signed up, plus which of the channels you find leads through turn into clients. It covers the lead side of the client journey, steps 1 to 7 on the map below. Use it to set your baseline this month and your target for next month. The comparison that matters is with your own last month, not with another trainer.",
    ]),
    ("M:R", "Help newer PTs set targets off their own baseline so the goal feels real.",
     "Help newer PTs set targets off their own baseline so the goal feels real. Open their numbers before a session: on your Metrics page, pick them in the Trainer filter and you see exactly what they see.", 1),
    ("AFTER", "It runs in four phases.", "It runs in four phases.", [
        "Your **My numbers** tab in the PT portal tracks your leads through steps 1 to 7 of this map, from Client Interest to signing up.",
    ]),
    ("M:R", "It keeps coaching conversations specific instead of a vague chat about being busier.",
     "It keeps coaching conversations specific instead of a vague chat about being busier. For steps 1 to 7, the PT's My numbers tab shows where their leads drop off. Pick them in the Trainer filter on your Metrics page and look at it together.", 1),
]

VISUAL = [
    "Some trainers don't say the price out loud at all. They walk the prospect through a short slide deck on a tablet or phone: the problem, the plan, what's included, then the options side by side.",
    "Showing two or three options changes the question the prospect is answering. A price said out loud is a yes-or-no decision. Options on a screen is a which-one decision, and that's a far easier place to sit. Nothing has to be held in their head either, which is the same reason you give the weekly total as one number.",
    "This is one way to do it, not the Fitaz Gym way. Use it, adapt it, or keep saying the number plainly. The principles in “Explaining Pricing with Confidence” hold either way.",
    "This structure came from **Dylan Heycox, INTNT Performance**, who walked the team through his own version in a development session.",
    "**The sequence**",
]
SEQUENCE = [
    ("1. The problem first, no numbers.", "Name three problems most of the people in front of you will recognise. They agree on the problem before a price exists in the room."),
    ("2. The solution, mapped one to one.", "The same three words, in the same order. Nothing new comes in."),
    ("3. An upgrade option, if you have one.", "Framed against the same three words again. Optional."),
    ("4. What's included, before the price.", "Show the value as a list first, then the number."),
    ("5. The options side by side.", "Mark the one most people start with, and put it in the middle rather than at an end. In the template that's twice a week, because it's the starting point this workbook recommends."),
    ("6. A way to sign up on the spot.", "A QR code to your own booking or payment link. The gap between “yes” and signed up is where people talk themselves out of it."),
    ("7. What happens next.", "Four numbered steps from locking in to the first session. Naming them takes the surprise out without turning it into a pitch."),
    ("8. Your terms, once, at the bottom.", "Stated flat and small. No apology."),
]
LAYOUT = [
    ("One flat add-on price across every option,", "so there's no maths."),
    ("The marked option in the middle,", "not at the top or the bottom."),
    ("Inclusions and terms given the same weight as the price.", ""),
]
VISUAL_END = [
    "What your actual numbers are is your business.",
    "**The template.** Open the Visual Pricing Template (view-only in Canva: canva.link/0yvcb61fuys728i) to see the whole sequence laid out, then build your own version in your own Canva, slides or whatever you use. The read-me on page 1 and the notes on page 9 explain how it's put together. Page 10 is Dylan's own build with his pricing taken out, so you can see what it looks like done properly. You're not copying his business. You're copying the thinking, then making it your own.",
    "The figures in the template are an example only, the same split Taylor uses earlier in this part: $80 per 45-minute session plus a flat $20 a week for the program and coaching app, so $100, $180 or $260 a week for one, two or three sessions. They aren't a gym rate and they aren't Dylan's. Swap in your own.",
]
BUL = "Be direct."  # an existing Part 7 bullet, the template for the sequence

SPECS[7] = [
    TITLE,
    # "complimentary PT consultation", matching the member emails (3 Dec 2026)
    ("R", "complimentary PT consultation and starter session already comes", "complimentary PT consultation already comes", 1),
    ("R", "complimentary PT session that comes with your membership", "complimentary PT consultation that comes with your membership", 2),
    ("M:R", "complimentary PT session with your membership", "complimentary PT consultation with your membership", 1),
    ("R", "The session's already yours.", "The consultation's already yours.", 1),
    # item 31
    ("R", "and your 24-hour cancellation policy. Vague", "and your cancellation policy. Vague", 1),
    # item 19, before "Handling Hesitations"
    ("BEFORE", "Handling Hesitations", "Explaining Pricing with Confidence", ["Showing Your Prices: The Visual Option"]),
    ("BEFORE", "Handling Hesitations", "Price is where new PTs flinch", VISUAL[:4]),
    ("BEFORE", "Handling Hesitations", "Price is where new PTs flinch", VISUAL[4:]),
    ("BEFORE", "Handling Hesitations", BUL, [f"**•  {a}**  {b}" for a, b in SEQUENCE]),
    ("BEFORE", "Handling Hesitations", "Price is where new PTs flinch", [
        "Steps 1, 4 and 5 do the work. The rest is scaffolding you talk over.",
        "Three things about how the prices are laid out make it easier to read:",
    ]),
    ("BEFORE", "Handling Hesitations", BUL, [f"**•  {a}**" + (f"  {b}" if b else "") for a, b in LAYOUT]),
    ("BEFORE", "Handling Hesitations", "Price is where new PTs flinch", VISUAL_END),
    ("ACT", "before", "Handling Hesitations", "Write your pricing line.",
     "For the clients you see most, what three problems would go on your first slide? Write them in the words a client would use, not yours."),
    ("M:NOTE", "before", "Handling Hesitations", "The split in the example, $80 per 45-minute session",
     "This is an example, not a method, and every PT sets their own prices. If the template ever reads as gym policy, fix it in how you introduce it (this section, the read-me page, how you talk about it in a session), not by making the template plainer. The template is shared view-only on purpose: it's a guide to look at, and each PT builds their own version. Never hand out an edit link, because that's how the master gets broken. Keep the credit to Dylan in: it tells every new PT that the best version in the room becomes the standard, whoever holds it, and a visible contribution buys better contributions next time."),
]

SPECS[8] = [
    TITLE,
    # item 14.1: Mel becomes Jane in Part 8
    ("W:R", "Mel", "Jane", 4),
    ("M:R", "Mel", "Jane", 9),
    # items 21 and 22
    ("R", "it celebrates a win, gives one useful tip, and opens the door", "it celebrates a win, plays back their thing, and opens the door", 1),
    ("AFTER", "Keep it human and specific.", "Keep it human and specific.", [
        "**Their thing** is an idea or plan the client came up with in session, or something personal they mentioned. A plan they came up with themselves is far more likely to stick than a tip you hand them. Near the end of a session, ask something like “What's one thing that would make [their tricky habit] easier this week?” and let them answer. If they're stuck, offer two options and let them choose. The check-in then plays it back: “Keen to hear how the shoes-by-the-door idea goes for Sunday's walk.”",
    ]),
    ("R", "Anything you want to hit harder next week?", "Anything you'd like to change up next week?", 1),
    ("AFTER", "How are the legs pulling up?", "Keep it human and specific.", [
        "**The check-in menu.** Pick one or two from each line, not all of them, so it never reads like a form:",
        "- **A win you noticed:** a technique improvement, consistency, something they did outside sessions, or how they handled a tough week.",
        "- **Their thing:** play back their idea or plan from the session, or follow up on something personal they mentioned (a work deadline, a kid's footy final).",
        "- **An open door:** “Anything I should know before Tuesday?”, “How's the body feeling?”, “What's coming up this week that might get in the way?” or “Anything you'd like to change up?”",
        "Keep it to three or four lines, and send it on the same day each week so clients come to expect it. A recurring reminder in your coaching app helps.",
    ]),
    ("R", "Draft a weekly check-in message you'd actually send.", "Draft a check-in for one of your current clients using the menu.", 1),
    # item 23
    ("R", "the first catch-up's on me.”", "the first catch-up's on me. And if you'd rather I didn't check in, just let me know. No hard feelings at all.”", 1),
    ("AFTER", "you popped into my head this week", "Be clear who you're chasing", [
        "A win-back offer promotes your service, so it needs a way to opt out, the same as the 2-month reconnect in Part 7. Honour any opt-out straight away, and don't contact that person about training again unless they reach out first. Open with something specific you remember about them, so it never reads like a mass text.",
    ]),
    # item 31
    ("M:R", "that breaches Google's policy and it's off-brand.", "that breaches Google's review policy.", 1),
    ("M:R", "keeps the reward on brand and inside the relationship", "keeps the reward about the coaching and inside the relationship", 1),
]

SPECS[9] = [
    TITLE,
    # item 24
    ("BEFORE", "Work out your power hours", "Batch similar tasks together", [
        "Your **power hours** are the times of day when you think most clearly and get your best work done. Save them for work that needs your full attention, such as programming, content and anything on the business, and use your lower-energy times for simpler tasks. Most people have a natural dip in alertness in the early afternoon, so that's a good window for lighter jobs.",
        "People also tend to work in one of two ways. A **time-block worker** gives a task a set amount of time, then moves on when the time's up, finished or not. A **set-outcome worker** picks a result and keeps going until it's done. Neither is better. Knowing which suits you helps you plan a week you'll actually stick to.",
    ]),
    # item 25
    ("AFTER", "Bookkeeping: a bookkeeper or BAS agent", "The test is simple.", [
        "Not every hand-off needs a person. AI tools can take a share of the load too, such as drafting captions in your voice, planning a month of content, turning session notes into tidy check-in messages, or writing first drafts of emails and admin. Set them up with your business details and the way you write, and treat what they produce as a first draft to check. Keep clients' personal and health information out of any AI tool unless you're sure it's stored securely.",
    ]),
    # item 26 (added 14 Dec 2026, applied on top of the 13 Dec rebuild)
    ("AFTER", "Expect these benchmarks to shift as the gym builds its own data.", "Expect these benchmarks to shift as the gym builds its own data.", [
        "**Business health** in the PT portal (the Business health tab) keeps all three sets for you: a weekly log, a monthly log, and a dashboard showing your latest numbers against your targets. Leads contacted, consults booked and sign-ons fill in from your own leads in the portal, including leads you add yourself. You enter sessions, clients, revenue and the monthly numbers. The targets start as rough starting points, the same ballparks as above, and you change them to suit you. It's optional.",
        "**It's private to you.** Only you can see your business health in the portal. The PT Manager can't, and there's no setting that changes that. Like any app, the system administrator has technical access to the database, but your dashboard is never viewed. If you want to talk your numbers through with someone, show them from your own login. If you leave, you can download your data and then delete it.",
    ]),
    ("M:R", "Use the weekly numbers to show them where they're actually losing people,",
     "The Business health tab is private to each PT and you can't see it, so ask them to walk you through their weekly numbers from their own login, and use that to show them where they're actually losing people,", 1),
]

SPECS[10] = [
    TITLE,
    # item 27
    ("R", "Twelve weeks ago you walked in with a qualification and a lot of questions. You've covered serious ground since:",
     "Whether you started this workbook with a brand new qualification or years on the floor, you've covered serious ground:", 1),
    ("R", "long after the onboarding is done.", "long after the last page of this workbook.", 1),
    ("R", "as a coach over these 12 weeks?", "as a coach while working through this workbook?", 1),
    ("R", "Goal: 4 hours of shadowing per week across your 12 weeks. Don't just stand there.",
     "If you're new: aim for 4 hours of shadowing per week across your first 12 weeks. If you've been on the floor a while, it's still worth booking in: an hour with a trainer whose style is different from yours, or who works with the kind of client you want more of. Either way, don't just stand there.", 1),
    ("M:R", "Hold PTs to the 4 hours a week.", "Hold new PTs to the 4 hours a week.", 1),
    ("M:R", "so they see a range of styles, not just one.",
     "so they see a range of styles, not just one. For existing PTs, point them at whoever does the thing they're trying to get better at.", 1),
    ("M:R", "Sit down with each PT at the end of the 12 weeks and run through these questions together.",
     "Sit down with each PT when they finish the workbook and run through these questions together, starting with their self-rating against Part 1's seven expectations. For a new PT that's the end of their first 12 weeks; for an existing PT it's whenever they get here.", 1),
    ("M:R", "the onboarding ended on a vote of confidence", "the workbook ended on a vote of confidence", 1),
    # item 30
    ("AFTER", "So take stock.", "So take stock.", [
        "Start with the seven expectations from Part 1: engagement and active participation, mastering client consultations, building strong client relationships, professional communication, time and schedule management, revenue and business development, and self-reflection and growth. Rate yourself one to five on each, honestly, and note your lowest two. Those two are a good place to start your development plan.",
    ]),
    ("ACT", "before", "biggest thing you've learned about yourself", "biggest thing you've learned about yourself",
     "Rate yourself one to five on each of Part 1's seven expectations. Which are your lowest two, and what's one thing you'll do about each?"),
]
