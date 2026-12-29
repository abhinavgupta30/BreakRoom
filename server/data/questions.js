export const QUESTIONS = [
  {
    id: "q1",
    category: "Workplace Culture",
    question: "Which popular workplace messaging tool was originally built as an internal chat for a video game studio?",
    options: ["Microsoft Teams", "Slack", "Google Chat", "Discord"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "Slack grew out of Tiny Speck's internal tool while building the game Glitch."
  },
  {
    id: "q2",
    category: "Tech & Internet",
    question: "What does the HTTP status code 418 famously mean?",
    options: ["Too Many Requests", "Payment Required", "I'm a teapot", "Gone"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "Defined in RFC 2324 as an April Fools' joke in 1998 for the Hyper Text Coffee Pot Control Protocol."
  },
  {
    id: "q3",
    category: "General Knowledge",
    question: "Which planet in our solar system rotates on its side at an axial tilt of about 98 degrees?",
    options: ["Saturn", "Neptune", "Uranus", "Venus"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "Uranus rolls around the Sun on its side, giving it extreme 42-year-long seasons."
  },
  {
    id: "q4",
    category: "Office Trivia",
    question: "In spreadsheet apps like Excel and Google Sheets, which shortcut usually jumps straight to the last cell with data in a direction?",
    options: ["Ctrl + Shift + D", "Ctrl + Arrow Key", "Alt + Arrow Key", "Shift + Tab"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "Ctrl + Arrow Key (Cmd + Arrow on Mac) jumps across contiguous data cells."
  },
  {
    id: "q5",
    category: "Geography",
    question: "Which country has the most time zones when including all its overseas territories?",
    options: ["Russia", "United States", "France", "Canada"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "France spans 12 time zones (13 during daylight saving) thanks to its territories worldwide."
  },
  {
    id: "q6",
    category: "Food & Coffee",
    question: "Which drink traditionally contains equal parts espresso, steamed milk, and milk foam?",
    options: ["Latte", "Americano", "Flat White", "Cappuccino"],
    correctIndex: 3,
    timeLimit: 15,
    explanation: "A classic cappuccino is a 1:1:1 ratio of espresso, steamed milk, and foam."
  },
  {
    id: "q7",
    category: "Tech History",
    question: "Who is widely credited as the world's first computer programmer for her notes on Charles Babbage's Analytical Engine?",
    options: ["Grace Hopper", "Ada Lovelace", "Margaret Hamilton", "Katherine Johnson"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "Ada Lovelace published the first algorithm intended for a machine in 1843."
  },
  {
    id: "q8",
    category: "Productivity",
    question: "The Pomodoro Technique traditionally uses work intervals of how many minutes?",
    options: ["15 minutes", "20 minutes", "25 minutes", "45 minutes"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "Francesco Cirillo named it after a tomato-shaped timer set for 25-minute focus sprints."
  },
  {
    id: "q9",
    category: "General Knowledge",
    question: "Which animal is known to have three hearts and blue blood?",
    options: ["Giant Squid", "Octopus", "Jellyfish", "Seahorse"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "Octopuses use copper-based hemocyanin in their blood, which turns blue when oxygenated."
  },
  {
    id: "q10",
    category: "Email & Etiquette",
    question: "What does the 'BCC' field stand for in an email?",
    options: ["Bulk Carbon Copy", "Back Channel Copy", "Blind Carbon Copy", "Broadcast Contact Copy"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "BCC hides recipients' email addresses from everyone else on the thread."
  },
  {
    id: "q11",
    category: "Science",
    question: "At what temperature are Celsius and Fahrenheit exactly equal?",
    options: ["0 degrees", "-32 degrees", "-40 degrees", "-273 degrees"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "Both scales intersect cleanly at -40°C = -40°F."
  },
  {
    id: "q12",
    category: "Pop Culture & Design",
    question: "Which color is NOT one of the four colors used in the standard Google logo?",
    options: ["Blue", "Yellow", "Purple", "Green"],
    correctIndex: 2,
    timeLimit: 15,
    explanation: "The Google logo uses blue, red, yellow, and green — no purple."
  },
  {
    id: "q13",
    category: "Business & Strategy",
    question: "In the SMART goal framework, what does the letter 'M' stand for?",
    options: ["Manageable", "Measurable", "Meaningful", "Mandatory"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "SMART stands for Specific, Measurable, Achievable, Relevant, and Time-bound."
  },
  {
    id: "q14",
    category: "World Facts",
    question: "Which city hosted the first modern Olympic Games in 1896?",
    options: ["Paris", "London", "Rome", "Athens"],
    correctIndex: 3,
    timeLimit: 15,
    explanation: "Athens hosted the inaugural modern Olympics in April 1896 with 14 participating nations."
  },
  {
    id: "q15",
    category: "Tech & Code",
    question: "In Git, which command creates a new branch and immediately switches to it?",
    options: ["git branch -s name", "git switch -c name", "git init -b name", "git commit -b name"],
    correctIndex: 1,
    timeLimit: 15,
    explanation: "`git switch -c <name>` (or `git checkout -b <name>`) creates and switches to a new branch."
  }
];

export function selectShuffledQuestions(count = 10) {
  const pool = [...QUESTIONS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const safeCount = Math.max(1, Math.min(pool.length, Number(count) || 10));
  return pool.slice(0, safeCount);
}
