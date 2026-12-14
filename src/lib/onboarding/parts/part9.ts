import type { OnboardingPart } from "../types";

export const part9: OnboardingPart = {
  number: 9,
  slug: "running-the-business",
  title: "Running the Business",
  intro:
    "Coaching is the craft. This part is the engine room: your time, your money, and the numbers that tell you whether the business is actually working.",
  sections: [
    {
      heading: "Setting SMART goals for your business",
      body: [
        "A business without goals drifts. Specific, Measurable, Achievable, Relevant, Time-bound.",
        "A vague goal: 'I want to grow my business.' The same goal, SMART: 'Grow to 25 active clients on recurring coaching within six months, by booking two consults a week and asking every happy client for one referral.'",
      ],
      activities: [
        {
          key: "smart-goal-conversions",
          prompt: "Turn each of these into a SMART business goal: 'I want more clients.' / 'I want a better social media presence.' / 'I want better work-life balance.'",
          multiline: true,
        },
        { key: "short-and-long-term-goal", prompt: "Write one short-term goal (next 12 months) and one long-term goal (2-5 years) for your business.", multiline: true },
      ],
      workedExample:
        "Taylor's six-month goal: “Build to 22 active clients on recurring coaching by the end of the half, holding two evening blocks a week for my shift workers, and keeping monthly churn under one client.” Specific, measurable, and pointed at the income she actually wants.",
      managerNote:
        "Push for measurable and tied to recurring revenue or active clients, not vanity metrics like follower count. A goal you can't put a number against is a wish. Make sure their deadlines are real.",
    },
    {
      heading: "The four types of work",
      body: [
        "**In the business** (delivering for current clients): training sessions, writing programs, session follow-ups, admin.",
        "**On the business** (growing it): marketing, lead generation, networking, your own education.",
        "**Time for you**: your own training, rest, family and friends, anything that recharges you.",
        "**Garbage tasks**: inefficient travel, busywork, anything you could delegate.",
        "New PTs spend nearly all their time in the business and almost none on it. The on-the-business work is what stops you being fully booked one month and scrambling the next.",
        "Your **power hours** are the times of day when you think most clearly and get your best work done. Save them for work that needs your full attention, such as programming, content and anything on the business, and use your lower-energy times for simpler tasks. Most people have a natural dip in alertness in the early afternoon, so that's a good window for lighter jobs.",
        "People also tend to work in one of two ways. A **time-block worker** gives a task a set amount of time, then moves on when the time's up, finished or not. A **set-outcome worker** picks a result and keeps going until it's done. Neither is better. Knowing which suits you helps you plan a week you'll actually stick to.",
      ],
      activities: [
        { key: "power-hours", prompt: "Work out your power hours. Are you a morning or evening person? Time-block or set-outcome worker? When are you sharpest?", multiline: true },
      ],
      managerNote:
        "The bucket new PTs neglect is ‘on the business’. They get busy training and the marketing stops, then in two months the pipeline is dry. Get them to protect a weekly block for it from day one.",
    },
    {
      heading: "Scheduling and time management",
      body: [
        "Recurring clients are the backbone of your week and your income, so lock them into consistent weekly slots first. Fill the gaps with one-off or newer clients. Then protect time for programming, admin, your own training, and a life outside the gym. Use one calendar and use it religiously.",
        "Here's what a perfect week can look like. This is Taylor's, built around early-morning and early-evening blocks for her shift-working clients, with the middle of the day kept for everything else.",
        "| Day | Time block | Activity |\n| --- | --- | --- |\n| Monday | 5:30am - 9:00am | Train clients (early block) |\n| | 9:00am - 10:30am | Personal workout |\n| | 10:30am - 12:30pm | Programming and client admin |\n| | 4:00pm - 7:00pm | Train clients (evening block) |\n| Tuesday | 5:30am - 9:00am | Train clients (early block) |\n| | 9:30am - 11:00am | Marketing and content |\n| | 11:00am - 12:30pm | Admin and session follow-ups |\n| | 4:00pm - 6:30pm | Train clients (evening block) |\n| Wednesday | 5:30am - 9:00am | Train clients (early block) |\n| | 9:00am - 10:30am | Personal workout |\n| | 10:30am - 12:30pm | Programming |\n| | Afternoon | Personal time |\n| Thursday | 5:30am - 9:00am | Train clients (early block) |\n| | 9:30am - 11:30am | Admin and lead follow-ups |\n| | 4:00pm - 7:00pm | Train clients (evening block) |\n| Friday | 5:30am - 9:00am | Train clients (early block) |\n| | 9:00am - 10:30am | Personal workout |\n| | 10:30am - 12:00pm | Programming and admin |\n| Saturday | 7:00am - 9:00am | Train clients (light morning) |\n| | 9:00am - 10:00am | Weekly review and planning |\n| Sunday | Rest | Recharge |",
        "A few things to notice: sessions are chunked into blocks so the day has shape and you're not driving back and forth. The middle of the day is for programming, admin and your own training. Weekends are kept light so you don't burn out.",
      ],
      activities: [
        {
          key: "perfect-week-plan",
          prompt: "Map out your own perfect week: client sessions, your own training, admin and programming, and personal time, Monday to Sunday.",
          multiline: true,
        },
      ],
      managerNote:
        "The mistake is letting the diary fill reactively, booking clients into whatever slot they ask for until the week is a patchwork. Coach them to set the blocks first, then offer clients the slots that exist.",
    },
    {
      heading: "Protecting your energy",
      body: [
        "Early starts, late finishes, other people's energy all day, and a business to run in the cracks. Set boundaries from day one and protect your recovery like you'd protect a client's.",
        "**Signs of burnout to watch for:** dreading sessions you used to look forward to, a shorter fuse with clients, tiredness a good sleep doesn't fix, letting your own training/food/recovery slide, admin piling up faster than you clear it, resenting clients for contacting you.",
        "**A word on imposter syndrome:** most new PTs feel like a fraud at some point. That feeling is normal, and it isn't evidence you're bad at your job. Competence comes from reps, not from waiting to feel ready. Lean on shadowing and your PT Manager.",
      ],
      activities: [
        { key: "energy-nonnegotiables", prompt: "What are your non-negotiables for protecting your energy? Think boundaries around hours, recovery, and time off.", multiline: true },
      ],
      managerNote:
        "Watch your PTs for the burnout signs above, especially in weeks 6 to 10 when the novelty wears off. Normalise imposter syndrome early so they don't read it as a sign they've chosen the wrong job. Remind them you're available any time, not just at shadowing.",
    },
    {
      heading: "Outsourcing: when and what",
      body: [
        "Ask: what could I drop entirely, what could I outsource, what do I genuinely need help with? Usual first candidates: admin (a VA for scheduling/invoicing), social media (someone to edit and schedule), bookkeeping (a bookkeeper or BAS agent).",
        "Not every hand-off needs a person. AI tools can take a share of the load too, such as drafting captions in your voice, planning a month of content, turning session notes into tidy check-in messages, or writing first drafts of emails and admin. Set them up with your business details and the way you write, and treat what they produce as a first draft to check. Keep clients' personal and health information out of any AI tool unless you're sure it's stored securely.",
        "The test: work out what an hour of your coaching time is worth. If a task sits well below that and drains you, paying someone to do it usually pays for itself.",
      ],
      activities: [
        { key: "outsource-candidate", prompt: "What's one task you could hand off in the next three months, and who could do it?", multiline: true },
      ],
      workedExample:
        "Taylor outsources bookkeeping first. An hour of her coaching is worth far more than the bookkeeper's hourly fee, and tax time stops being a fortnight of dread. Social scheduling is next on her list once cash flow is steady.",
      managerNote:
        "PTs hold onto admin and bookkeeping far too long because handing it over feels like an expense, not an investment. Frame it against their effective hourly rate: an hour they claw back is an hour they can coach or rest.",
    },
    {
      heading: "Tracking your business health",
      body: [
        "Three sets of numbers, checked on different rhythms.",
        "**Sales metrics (weekly):** leads contacted, booked consults, consults reaching a sales chat, sign-ons. Orientation while building your book: contact 5-10 leads/week, turn about half into booked consults, sign roughly 4-6 of every 10 you sit down with.",
        "**Business metrics (weekly):** paid sessions delivered, active paying clients, recurring revenue, sessions per client (two a week is the default for meaningful progress). A PT ramping up builds toward 15-20 active clients in six months; established sits around 25-35 active clients and 20-30 sessions/week.",
        "**Experience metrics (monthly):** churn, average length of stay, referrals. Healthy is roughly: monthly churn under 5%, average stay 9-12+ months, a referral or two a month. A churn spike with falling referrals is an experience problem, not a marketing one.",
        "**Business health** in the portal (the Business health tab) keeps all three for you: a weekly log, a monthly log, and a dashboard showing your latest numbers against your targets. Leads contacted, consults booked and sign-ons fill in from your own leads in the portal, including leads you add yourself. You enter sessions, clients, revenue and the monthly numbers. The targets start as rough starting points, the same ballparks as above, and you change them to suit you. It's optional.",
        "**It's private to you.** Only you can see your business health in the portal. The PT Manager can't, and there's no setting that changes that. Like any app, the system administrator has technical access to the database, but your dashboard is never viewed. If you want to talk your numbers through with someone, show them from your own login. If you leave, you can download your data and then delete it.",
      ],
      activities: [
        { key: "business-health-tracking-plan", prompt: "Which numbers will you track each week and each month, and where will you keep them?", multiline: true },
      ],
      links: [
        {
          label: "Business health (your private weekly and monthly logs and dashboard)",
          url: "/admin/business-health",
        },
      ],
      managerNote:
        "Most new PTs obsess over the top of the funnel (chase more leads) when their real leak is the sales chat. The Business health tab is private to each PT and you can't see it, so ask them to walk you through their weekly numbers from their own login, and use that to show them where they're actually losing people. The sessions-per-client number is the early-warning metric: a client quietly dropping from twice a week to once a fortnight rarely announces they're leaving, the frequency just fades. On churn, make sure they capture the why behind every cancellation, not just the number. A pattern of ‘too expensive’ is a value-framing problem, ‘got bored’ is a programming or community problem. Read churn alongside referrals before they conclude it's a marketing issue.",
    },
    {
      heading: "Reassessing your business model",
      body: [
        "At some point your workload stops working for you: fully booked and turning people away, exhausted, or income still isn't there. Four levers: **raise your rates** (set it, notify by email with notice; you don't renegotiate client by client), **cut expenses**, **reduce your load**, **bring on help**.",
      ],
      activities: [
        { key: "reassess-signal-and-lever", prompt: "What will be your signal that it's time to reassess, and which lever would you pull first?", multiline: true },
      ],
      workedExample:
        "Taylor hits fully booked with a waitlist forming. Rather than cram in more hours, she lifts her rate, emails existing clients four weeks out with a warm, clear note, and starts new clients at the higher price. She loses one client, nets more income, and gets her evenings back.",
      managerNote:
        "The most common issue by a mile is undercharging, not overwork. PTs are terrified a rate rise will empty their book. Reassure them: in a subscription model continuation is the default, so a well-communicated rise loses very few clients and the ones who stay are worth more. Coach them through the email rather than letting them avoid it.",
    },
  ],
};
