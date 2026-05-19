"use client";

import { ChevronLeft, ChevronRight, Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AdminContextBarProps = {
  mode: "slide" | "deck" | "overview";
  deckName: string;
  slideNumber?: number;
  slideTotal?: number;
  nextSlideLabel?: string | null;
  reviewedCount?: number;
  canGoPrev: boolean;
  canGoNext: boolean;
  busy: boolean;
  onNavigateUploaded: () => void;
  onNavigateDeck: () => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpToNextReview?: () => void;
  onSave: () => void;
  saveLabel: string;
};

export function AdminContextBar({
  mode,
  deckName,
  slideNumber,
  slideTotal,
  nextSlideLabel,
  reviewedCount,
  canGoPrev,
  canGoNext,
  busy,
  onNavigateUploaded,
  onNavigateDeck,
  onPrev,
  onNext,
  onJumpToNextReview,
  onSave,
  saveLabel
}: AdminContextBarProps) {
  const crumbClass = "text-sm text-muted-foreground transition hover:text-foreground";

  return (
    <div className="sticky top-0 z-10 border-b border-border bg-background/95 pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <nav className="flex flex-wrap items-center gap-1.5 text-sm" aria-label="Metadata location">
        <button type="button" onClick={onNavigateUploaded} className={crumbClass}>
          Uploaded content
        </button>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 rotate-0 text-muted-foreground/60" aria-hidden />
        <button type="button" onClick={onNavigateDeck} className={cn(crumbClass, "font-medium text-foreground")}>
          {deckName}
        </button>
        {mode === "slide" && slideNumber != null && slideTotal != null ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
            <span className="text-sm font-semibold">
              Slide {slideNumber} of {slideTotal}
            </span>
          </>
        ) : null}
        {mode === "deck" ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" aria-hidden />
            <span className="text-sm font-semibold">Deck defaults</span>
          </>
        ) : null}
      </nav>

      {mode === "slide" && slideTotal != null && reviewedCount != null ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {reviewedCount} of {slideTotal} slides approved
        </p>
      ) : null}

      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1">
          {mode === "slide" && nextSlideLabel ? (
            <p className="truncate text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Next:</span> {nextSlideLabel}
            </p>
          ) : mode === "deck" ? (
            <p className="text-sm text-muted-foreground">Shared metadata applied to all slides in this deck.</p>
          ) : (
            <p className="text-sm text-muted-foreground">Select deck defaults or a slide from the middle column.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "slide" ? (
            <>
              <Button variant="outline" size="sm" onClick={onPrev} disabled={!canGoPrev}>
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button variant="outline" size="sm" onClick={onNext} disabled={!canGoNext}>
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
              {onJumpToNextReview ? (
                <Button variant="outline" size="sm" onClick={onJumpToNextReview}>
                  Next needing review
                </Button>
              ) : null}
            </>
          ) : null}
          {(mode === "slide" || mode === "deck") && (
            <Button variant="primary" size="sm" onClick={onSave} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saveLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}