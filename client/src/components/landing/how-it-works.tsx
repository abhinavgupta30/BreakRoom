import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SectionHeading } from "@/components/landing/section-heading";
import { howItWorksSteps } from "@/lib/content";

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <SectionHeading
          eyebrow="How it works"
          title="From a room code to a full team on the board"
          description="Four steps take a group from a quiet break to a shared quiz. The host runs the room. Everyone else joins from the device in front of them."
        />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2">
          {howItWorksSteps.map((step) => (
            <li key={step.step}>
              <Card className="h-full bg-card/80 transition duration-200 hover:-translate-y-0.5 hover:ring-primary/40">
                <CardHeader>
                  <p className="font-mono text-xs text-primary">{step.step}</p>
                  <CardTitle className="text-lg">{step.title}</CardTitle>
                  <CardDescription className="text-sm leading-6">
                    {step.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
