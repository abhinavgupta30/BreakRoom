import type {
  Feature,
  HowItWorksStep,
  NavLink,
  Tournament,
} from "@/types/landing";

export const navLinks: NavLink[] = [
  { label: "Home", href: "#top" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "About", href: "#about" },
];

export const howItWorksSteps: HowItWorksStep[] = [
  {
    step: "01",
    title: "Create a room",
    description:
      "A host opens BreakRoom and starts a quiz room for the team. Setup stays short so the break can start on time.",
  },
  {
    step: "02",
    title: "Share the room code",
    description:
      "Every room gets a short code. Drop it in chat, put it on a screen, or read it out before the round begins.",
  },
  {
    step: "03",
    title: "Employees join from their devices",
    description:
      "Players open BreakRoom on a phone or laptop, enter the code, and land in the same room. No app install.",
  },
  {
    step: "04",
    title: "Start playing and compete on the leaderboard",
    description:
      "The host starts the quiz. Scores update as the room plays, and the leaderboard shows who is ahead.",
  },
];

export const features: Feature[] = [
  {
    icon: "code",
    title: "Room codes",
    description:
      "A unique code is the invite. Anyone with the code can join the session from their own device.",
  },
  {
    icon: "users",
    title: "Host-led games",
    description:
      "One person creates the room, welcomes the team, and starts the quiz when everyone is in.",
  },
  {
    icon: "trophy",
    title: "Live leaderboard",
    description:
      "Standings stay visible so the room can follow the race without passing a spreadsheet around.",
  },
  {
    icon: "devices",
    title: "Phones and laptops",
    description:
      "The same room works on a desk setup or a phone in the break area. Layouts stay readable either way.",
  },
  {
    icon: "timer",
    title: "Built for a short break",
    description:
      "Rounds are meant to fit between meetings: join, play a set of questions, and get back to the day.",
  },
  {
    icon: "shield",
    title: "Office-ready sessions",
    description:
      "Quizzes stay team-friendly. Hosts run a shared game instead of a public free-for-all.",
  },
];

export const tournaments: Tournament[] = [
  {
    title: "Friday Trivia Cup",
    description:
      "A weekly company round. Departments play the same question set and finish with one shared leaderboard.",
    meta: "20 minutes",
    cadence: "Weekly",
  },
  {
    title: "Department Derby",
    description:
      "Sales, product, and ops each field a room. Winners carry a running score into the next meetup.",
    meta: "Team vs team",
    cadence: "Monthly",
  },
  {
    title: "New-hire Welcome Round",
    description:
      "A lighter quiz for onboarding week. New teammates learn names, office lore, and how the team plays.",
    meta: "Icebreaker",
    cadence: "Onboarding",
  },
];
