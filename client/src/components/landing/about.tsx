import { CtaButtons } from "@/components/landing/cta-buttons";

export function About() {
  return (
    <section id="about" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="text-sm font-medium tracking-wide text-primary">About</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            A break that still feels like the team
          </h2>
          <div className="mt-5 space-y-4 text-base leading-7 text-muted-foreground">
            <p>
              BreakRoom is built for offices that want a shared game without
              booking a special setup. The host creates the room. Colleagues
              join with a code from the phone in their pocket or the laptop on
              their desk.
            </p>
            <p>
              The point is simple: a few questions, a visible leaderboard, and
              a reason for people who do not sit together to play the same
              round.
            </p>
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-card/80 p-6 sm:p-8">
          <h3 className="text-xl font-semibold tracking-tight">
            Ready for the next break?
          </h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Start with a room, share the code, and bring the team onto one
            leaderboard.
          </p>
          <CtaButtons className="mt-6" />
        </div>
      </div>
    </section>
  );
}
