import { Phone } from "lucide-react";
import { restaurant } from "@/lib/restaurant";
import { cn } from "@/lib/utils";

export function CallButton({ className }: { className?: string }) {
  return (
    <a
      href={restaurant.phone.href}
      aria-label={`Call ${restaurant.phone.label}`}
      className={cn(
        "inline-flex items-center justify-center bg-foreground text-background",
        className,
      )}
    >
      <Phone aria-hidden className="size-5" />
    </a>
  );
}
