import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SectionHeading } from "@/components/landing/section-heading";
import { tournaments } from "@/lib/content";

export function Tournaments() {
  return (
    <section id="tournaments" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="Office tournaments"
          title="Formats that fit the calendar"
          description="Use BreakRoom for a standing Friday quiz, a department rivalry, or a welcome round for people who just joined the team."
        />
        <ul className="mt-12 grid gap-4 lg:grid-cols-3">
          {tournaments.map((tournament) => (
            <li key={tournament.title}>
              <Card className="h-full bg-gradient-to-b from-primary/10 to-card transition duration-200 hover:-translate-y-0.5 hover:ring-primary/40">
                <CardHeader>
                  <p className="text-xs font-medium tracking-wide text-primary">
                    {tournament.cadence}
                  </p>
                  <CardTitle className="text-lg">{tournament.title}</CardTitle>
                  <CardDescription className="leading-6">
                    {tournament.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="inline-flex rounded-full border border-border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                    {tournament.meta}
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
