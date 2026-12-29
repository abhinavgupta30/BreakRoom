import Link from "next/link";
import { LogIn, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CtaButtonsProps = {
  className?: string;
};

const actionClass = "h-11 rounded-xl px-5 text-sm";

export function CtaButtons({ className }: CtaButtonsProps) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row", className)}>
      <Link
        href="/play"
        className={cn(buttonVariants({ size: "lg" }), actionClass)}
      >
        <Plus aria-hidden="true" />
        Create a Room
      </Link>
      <Link
        href="/play?mode=join"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          actionClass,
          "bg-background/40",
        )}
      >
        <LogIn aria-hidden="true" />
        Join a Game
      </Link>
    </div>
  );
}
