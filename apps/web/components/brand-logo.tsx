import { cn } from "@/lib/utils";

export function BrandLogo({ expanded }: { expanded: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-center", expanded ? "gap-2.5" : "justify-center")}>
      <img
        src="/brand/deckr-D.png"
        alt=""
        className="h-6 w-6 shrink-0 object-contain"
        draggable={false}
      />
      <div
        className={cn(
          "min-w-0 overflow-hidden transition-[opacity,transform,width] duration-200 ease-out",
          expanded ? "w-[90px] translate-x-0 opacity-100" : "w-0 -translate-x-1 opacity-0"
        )}
      >
        <img
          src="/brand/deckr-text.png"
          alt="DECKR Proposal intelligence"
          className="h-5 w-auto max-w-none object-contain"
          draggable={false}
        />
      </div>
    </div>
  );
}
