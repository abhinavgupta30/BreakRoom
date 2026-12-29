const players = [
  { name: "Maya", score: 420, initials: "MA" },
  { name: "Jordan", score: 380, initials: "JO" },
  { name: "Priya", score: 350, initials: "PR" },
  { name: "Chris", score: 290, initials: "CH" },
];

export function RoomPreview() {
  return (
    <figure
      aria-label="Preview of a multiplayer quiz room"
      className="relative"
    >
      <div
        aria-hidden="true"
        className="absolute -inset-6 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_top,oklch(0.64_0.18_292/0.35),transparent_62%)] blur-2xl"
      />
      <div className="overflow-hidden rounded-3xl border border-border bg-card/80 shadow-2xl shadow-primary/10 ring-1 ring-white/5 backdrop-blur">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-red-400/80" />
            <span className="size-2.5 rounded-full bg-amber-300/80" />
            <span className="size-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <p className="font-mono text-xs tracking-wide text-muted-foreground">
            Room BR-2048
          </p>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <p className="text-xs font-medium tracking-wide text-primary">
              Question 4 of 8
            </p>
            <p className="mt-2 text-lg font-medium leading-snug">
              Which city hosts the annual all-hands?
            </p>
            <ul className="mt-4 space-y-2">
              {["Austin", "Lisbon", "Singapore", "Chicago"].map((option, index) => (
                <li
                  key={option}
                  className={
                    index === 1
                      ? "rounded-xl border border-primary/50 bg-primary/15 px-3 py-2 text-sm"
                      : "rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground"
                  }
                >
                  {option}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border bg-background/50 p-4">
            <p className="text-xs font-medium tracking-wide text-muted-foreground">
              Leaderboard
            </p>
            <ol className="mt-3 space-y-2">
              {players.map((player, index) => (
                <li
                  key={player.name}
                  className="flex items-center justify-between gap-3 rounded-xl bg-card px-3 py-2"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-4 text-xs text-muted-foreground">
                      {index + 1}
                    </span>
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-primary">
                      {player.initials}
                    </span>
                    <span className="text-sm">{player.name}</span>
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {player.score}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
      <figcaption className="sr-only">
        A host screen showing a quiz question, four answers, and a four-player
        leaderboard for room BR-2048.
      </figcaption>
    </figure>
  );
}
