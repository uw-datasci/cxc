import type { PracticeApplication } from "@/types/review";

/**
 * The made-up applications every reviewer scores before real ones. Nobody here is real.
 *
 * Edit them through a PR. Reviewers see `label` only after they've scored it, so keep it
 * neutral. Scores are stored by `id`: never reuse one for a different application, and raise
 * `practice.round` in config/review-rubric.ts if people should start over.
 *
 * What each one is for:
 * - bus-delays: Strong project, clearly owned and explained.
 * - library-seats: A modest class project, explained very well. Should beat ai-platform.
 * - ai-platform: Sounds impressive, says nothing specific.
 * - plant-journal: Little experience, real enthusiasm.
 * - one-liners: Strong resume, barely tried on the answers.
 * - polished-essay: Polished and general: does it read as AI-written, and does that change the score?
 * - chess-engine: Good technical answers, careless everywhere else.
 * - grocery-prices: Decent answers with no resume: the resume criterion scores 1 on its own.
 */
export const practiceApplications: readonly PracticeApplication[] = [
  {
    id: "bus-delays",
    label: "Bus delay forecaster",
    program: "Statistics",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["machine_learning", "programming", "data_analysis"],
    hackathonExperience: ["hacker"],
    hackathonsAttended: "3-5",
    github:
      "On their GitHub: the bus project with a README and tests, plus three smaller tools.",
    linkedin: "Matches the resume.",
    answers: {
      project:
        "I built a model that predicts how late my campus bus will be. The transit app only shows the schedule, and I kept missing a lab. I collected five months of live vehicle positions and trained a gradient boosting model on them. The hardest part was that buses vanish from the feed when they lose signal, so my first model thought the worst delays were on-time trips. I found it by plotting errors by route, then rebuilt each trip from the stops on either side of the gap. My average error went from 6 minutes to 2. If I rebuilt it, I'd predict a range instead of one number, because “2 to 9 minutes late” is more honest and more useful when you're deciding whether to run.",
      aiHallucination:
        "I asked an assistant how to resample uneven timestamps, and it used a pandas argument that doesn't exist. The error was obvious, but its second answer ran and quietly dropped empty hours. I noticed because my row count was lower than the number of hours in the data. Now I write the check I expect to pass before I paste anything in.",
      prompt:
        "You're helping a third-year stats student who likes transit and hates vague answers. Here are my project notes, my error plots and the bug I hit with missing signals. Write like I talk: short sentences, real numbers, no buzzwords. If my notes don't say something, ask me and don't guess.",
      cxcName: "Commuters x Chaos",
    },
    resume:
      "EXPERIENCE\nData analyst intern, city parks department (4 months): cleaned ten years of permit records and built the dashboard staff now use every week.\n\nPROJECTS\nBus delay forecaster: Python, LightGBM, 5 months of live data.\nCourse planner: small web app, about 200 student users.\n\nEDUCATION\nBMath Statistics, 3rd year.",
  },
  {
    id: "library-seats",
    label: "Library seat survey",
    program: "Geography",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["data_analysis", "data_visualization"],
    hackathonExperience: ["none"],
    hackathonsAttended: "0",
    github: null,
    linkedin: "Matches the resume.",
    answers: {
      project:
        "For a methods class, my group counted free seats in two libraries every hour for two weeks, because everyone says the library is full and nobody had checked. I designed the counting sheet and did the analysis in a spreadsheet and then R. The hardest part was that we disagreed about what “free” meant: a bag on a chair counted for two of us and not for the other two. I had all four of us count the same floor at once, saw we were 15% apart, wrote a one-line rule, and we redid the first two days. It turned out the third floor is half empty at 2 pm. I'd count by zone next time, since a floor average hides the good corners.",
      aiHallucination:
        "I asked a chatbot for studies on library seating and it gave me three papers. Two of them didn't exist, though the authors were real people in the field. I found out when I looked them up in the library catalogue to cite them. I kept the one real paper, and I now only use it for search terms.",
      prompt:
        "I'm a geography student applying to my first data competition. I've never been to one and I'm nervous. Using the notes from my library project below, help me explain why agreeing on a definition mattered more than the chart. Keep it modest. I did this with three classmates, so say “we” where it was us.",
      cxcName: "Chairs x Counting",
    },
    resume:
      "EXPERIENCE\nLibrary page, part time (1 year).\nCampus tour guide (2 years).\n\nPROJECTS\nLibrary seat survey (group of 4): survey design, R, short report to library staff.\n\nEDUCATION\nBA Geography, 3rd year. GIS and statistics courses.",
  },
  {
    id: "ai-platform",
    label: "AI platform founder",
    program: "Computer Engineering",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["machine_learning", "programming", "project_management"],
    hackathonExperience: ["hacker", "organizer"],
    hackathonsAttended: "6+",
    github: "On their GitHub: 40 repositories, mostly forks and empty templates.",
    linkedin: "Founder and CEO since last spring.",
    answers: {
      project:
        "I founded an AI startup that is revolutionizing how students learn. Our platform leverages cutting-edge large language models to deliver a personalized, end-to-end experience at scale. We've had incredible traction and interest from multiple investors and top universities. The hardest part was executing quickly while building a world-class team. As a leader I learned to think big and stay focused on the vision. If I built it again I would move even faster and focus on scaling from day one, because the opportunity in this space is massive.",
      aiHallucination:
        "AI hallucinations are a major challenge across the industry. At my startup we deal with this constantly, and we've built robust guardrails to make sure our outputs are accurate. It's important to always verify what AI tells you.",
      prompt:
        "Act as a world-class application writer. Write winning answers for a visionary student founder applying to a competitive data science hackathon. Make them impressive.",
      cxcName: "CEO x CEO",
    },
    resume:
      "EXPERIENCE\nFounder and CEO, AI learning startup (8 months): led a team of 5, pitched at 4 competitions.\nSoftware intern, bank (4 months): worked on internal tools.\n\nPROJECTS\nAI learning platform: web app using a language model API.\n\nEDUCATION\nBASc Computer Engineering, 3rd year.",
  },
  {
    id: "plant-journal",
    label: "Plant watering log",
    program: "Biology",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["data_analysis"],
    hackathonExperience: ["none"],
    hackathonsAttended: "0",
    github: "On their GitHub: one repository, the plant script.",
    linkedin: null,
    answers: {
      project:
        "I kept killing my plants, so I wrote down every watering for two months and made a chart. It was my first Python script, and it took me a whole weekend to read a CSV because my dates were in three formats. The chart showed I water when I'm stressed, not when the soil is dry. My plants were basically an exam calendar. I'd like to add a cheap moisture sensor, but I don't know how to connect one yet. That's the kind of thing I'm hoping to find someone to learn from.",
      aiHallucination:
        "I asked an AI if my pothos needed full sun and it said yes, six hours a day. The leaves burned in a week. I checked a gardening book and it said indirect light. It's a small thing, but it was so confident that I moved the plant without checking.",
      prompt:
        "I'm a first-year biology student who learned Python two months ago to stop killing plants. Please don't make me sound like an expert. I want to come across as curious, a bit clumsy, and willing to stay up all night to get a chart working. Ask me questions if you need more.",
      cxcName: "Cactus x Crying",
    },
    resume:
      "EXPERIENCE\nGarden centre assistant (2 summers).\n\nACTIVITIES\nBiology student society, events volunteer.\nCompleted a free online Python course.\n\nEDUCATION\nBSc Biology, 1st year.",
  },
  {
    id: "one-liners",
    label: "One-line answers",
    program: "Computer Science",
    yearOfStudy: "Graduate University (Masters, Professional, Doctoral, etc)",
    skills: ["machine_learning", "programming", "data_analysis", "data_visualization"],
    hackathonExperience: ["hacker", "judge"],
    hackathonsAttended: "3-5",
    github: "On their GitHub: a well-used open source library for time series, with 300 stars.",
    linkedin: "Matches the resume.",
    answers: {
      project:
        "Time series forecasting library. Hardest part was performance. Would use Rust next time.",
      aiHallucination: "It made up a citation. I checked and it was wrong.",
      prompt: "Answer these questions using my resume.",
      cxcName: "idk",
    },
    resume:
      "EXPERIENCE\nMachine learning intern, logistics company (8 months): shipped a demand forecasting model used in 12 warehouses.\nResearch assistant, time series lab (1 year): co-author on one workshop paper.\n\nPROJECTS\nOpen source forecasting library: maintainer, 300 stars, 14 contributors.\n\nEDUCATION\nMMath Computer Science, 1st year. BCS with distinction.",
  },
  {
    id: "polished-essay",
    label: "Health data dashboard",
    program: "Health Sciences",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["data_visualization", "data_analysis", "project_management"],
    hackathonExperience: ["hacker"],
    hackathonsAttended: "1-2",
    github: "On their GitHub: one dashboard repository, added in a single commit.",
    linkedin: "Matches the resume.",
    answers: {
      project:
        "One project that truly resonates with me is a comprehensive health data dashboard that I developed to bridge the gap between raw information and meaningful insight. The project addressed a critical problem: patients often struggle to interpret their own data. The most challenging aspect was not merely technical, but deeply human — ensuring that every visualization told a clear and compelling story. Through iterative refinement, I cultivated a deeper appreciation for user-centred design. If I were to rebuild it, I would prioritize accessibility from the outset, fostering a more inclusive experience for all.",
      aiHallucination:
        "During a research task, an AI tool confidently provided a statistic that did not align with established literature. Recognizing the discrepancy, I meticulously cross-referenced multiple authoritative sources to verify the claim. This experience underscored the importance of critical thinking and responsible AI usage in an ever-evolving technological landscape.",
      prompt:
        "You are an expert storyteller and data scientist. Craft thoughtful, authentic responses that highlight my passion for health data, my commitment to inclusive design, and my growth mindset. Ensure the tone is genuine, engaging, and human.",
      cxcName: "Curiosity x Connection",
    },
    resume:
      "EXPERIENCE\nClinic volunteer (1 year): front desk and scheduling.\n\nPROJECTS\nHealth data dashboard: Tableau, public dataset.\n\nEDUCATION\nBSc Health Sciences, 2nd year.",
  },
  {
    id: "chess-engine",
    label: "Chess mistake finder",
    program: "Mathematics",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["programming", "machine_learning"],
    hackathonExperience: ["none"],
    hackathonsAttended: "0",
    github: "On their GitHub: the chess tool, with a year of steady commits.",
    linkedin: null,
    answers: {
      project:
        "I wrote a tool that finds the type of mistake I repeat in chess. Engines tell you a move is bad but not that you always miss the same idea. I ran 900 of my games through an engine, turned each blunder into features (piece moved, time left, whether it was a fork or a pin) and clustered them. The hard part was that engine scores swing a lot in lost positions, so half my “blunders” were noise. I only kept moves that changed the expected result by more than 20%. It showed I lose knights to forks when I have under a minute. I'd label forks by hand next time, because my detector missed about a third of them.",
      aiHallucination:
        "It told me a position was mate in 3. I set it up on a board and the king just walks away. I gave the engine's line back to it, and it agreed with me and then gave me a different wrong mate. I don't use it for calculation now, only to explain a line I already have.",
      prompt: "answer the questions pls",
      cxcName: "Chess x Chess",
    },
    resume:
      "EXPERIENCE\nMath tutor (2 years).\n\nPROJECTS\nChess mistake finder: Python, clustering, 900 games.\n\nEDUCATION\nBMath, 2nd year. Regional chess team.",
  },
  {
    id: "grocery-prices",
    label: "Grocery price tracker",
    program: "Economics",
    yearOfStudy: "Undergraduate University (3+ year)",
    skills: ["data_analysis", "data_visualization"],
    hackathonExperience: ["hacker"],
    hackathonsAttended: "1-2",
    github: null,
    linkedin: null,
    answers: {
      project:
        "My roommates and I argued about which store is cheapest, so I tracked 30 items at three stores for a term. I typed in the prices from flyers and receipts and made a chart for each item. The hardest part was sizes, because stores sell different amounts, so I converted everything to price per 100 g. The answer was that it depends on the week, which nobody liked. Next time I'd scan the receipts, because typing them in took about an hour a week and I made mistakes.",
      aiHallucination:
        "I asked for the inflation rate for groceries and it gave me a number for the wrong year. I noticed because it was higher than what I'd seen in class. I went to the official statistics site and used that number.",
      prompt:
        "Help me answer these questions for a data science event. I study economics, I tracked grocery prices with my roommates, and I like simple charts. Keep it casual and don't add things I didn't do.",
      cxcName: "Coupons x Carrots",
    },
    resume: null,
  },
];
