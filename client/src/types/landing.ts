export type NavLink = {
  label: string;
  href: string;
};

export type HowItWorksStep = {
  step: string;
  title: string;
  description: string;
};

export type Feature = {
  title: string;
  description: string;
  icon: "code" | "users" | "trophy" | "devices" | "timer" | "shield";
};

export type Tournament = {
  title: string;
  description: string;
  meta: string;
  cadence: string;
};
