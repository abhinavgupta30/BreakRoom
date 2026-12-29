import { CtaButtons } from "@/components/landing/cta-buttons";
import { RoomPreview } from "@/components/landing/room-preview";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,oklch(0.42_0.14_292/0.35),transparent_50%),radial-gradient(ellipse_at_bottom_right,oklch(0.32_0.08_250/0.35),transparent_45%)]"
      />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
        <div>
          <p className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            The Office Game Arena
          </p>
          <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
            Bring Your Team Together. Play. Compete. Connect.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg">
            BreakRoom is a multiplayer office gaming platform. A host creates
            a quiz room, shares a unique code, and the team joins from phones
            or laptops to play together and follow a live leaderboard.
          </p>
          <CtaButtons className="mt-8" />
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
            <div>
              <dt className="text-xs text-muted-foreground">Join with</dt>
              <dd className="mt-1 text-sm font-medium">A room code</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Play on</dt>
              <dd className="mt-1 text-sm font-medium">Any device</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Follow</dt>
              <dd className="mt-1 text-sm font-medium">The board</dd>
            </div>
          </dl>
        </div>
        <RoomPreview />
      </div>
    </section>
  );
}
