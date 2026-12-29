import { Gamepad2 } from "lucide-react";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
};

export function Logo({ className }: LogoProps) {
  return (
    <a
      href="#top"
      className={cn(
        "inline-flex items-center gap-2.5 rounded-xl text-base font-semibold tracking-tight text-foreground",
        className,
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
        <Gamepad2 className="size-4" aria-hidden="true" />
      </span>
      BreakRoom
    </a>
  );
}
