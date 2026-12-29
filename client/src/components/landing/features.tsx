import {
  Hash,
  ShieldCheck,
  Smartphone,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SectionHeading } from "@/components/landing/section-heading";
import { features } from "@/lib/content";
import type { Feature } from "@/types/landing";

const icons: Record<Feature["icon"], LucideIcon> = {
  code: Hash,
  users: Users,
  trophy: Trophy,
  devices: Smartphone,
  timer: Timer,
  shield: ShieldCheck,
};

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Features"
          title="Everything a team needs for one shared game"
          description="BreakRoom keeps the session simple: a host, a code, players on their own screens, and a leaderboard the room can follow."
        />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = icons[feature.icon];
            return (
              <li key={feature.title}>
                <Card className="h-full bg-card/80 transition duration-200 hover:-translate-y-0.5 hover:ring-primary/40">
                  <CardHeader>
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <CardTitle className="mt-3">{feature.title}</CardTitle>
                    <CardDescription className="leading-6">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
