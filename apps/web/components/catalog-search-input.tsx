"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { fetchAssetSuggestions } from "@/lib/api";
import type { SearchSuggestion } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export function CatalogSearchInput({
  value,
  onChange,
  onSubmit,
  onApplyFilter,
  className,
  disabled = false
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onApplyFilter?: (type: string, value: string) => void;
  className?: string;
  disabled?: boolean;
}) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const debouncedValue = useDebouncedValue(value, 300);

  useEffect(() => {
    if (debouncedValue.trim().length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }

    let cancelled = false;
    setLoadingSuggestions(true);
    void fetchAssetSuggestions(debouncedValue, 10)
      .then((response) => {
        if (!cancelled) {
          setSuggestions(response.items);
          setActiveIndex(-1);
        }
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSuggestions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedValue]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function applySuggestion(suggestion: SearchSuggestion) {
    if (suggestion.action === "filter" && onApplyFilter) {
      onApplyFilter(suggestion.type, suggestion.value);
      onChange("");
    } else {
      onChange(suggestion.value);
      onSubmit?.();
    }
    setOpen(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || !suggestions.length) {
      if (event.key === "Enter") {
        setOpen(false);
        onSubmit?.();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % suggestions.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => (current <= 0 ? suggestions.length - 1 : current - 1));
      return;
    }
    if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      applySuggestion(suggestions[activeIndex]);
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const showSuggestions = open && value.trim().length >= 2 && (suggestions.length > 0 || loadingSuggestions);

  return (
    <div ref={rootRef} className={cn("relative min-w-0 flex-1", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        role="combobox"
        aria-expanded={showSuggestions}
        aria-controls={showSuggestions ? listboxId : undefined}
        aria-autocomplete="list"
        className="h-10 rounded-lg bg-surface pl-9"
        placeholder="Search slides, clients, industry, platform, content..."
      />

      {showSuggestions ? (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-50 max-h-72 overflow-auto rounded-lg border border-border bg-surface py-1 shadow-panel"
        >
          {loadingSuggestions ? (
            <li className="px-3 py-2 text-xs text-muted-foreground">Finding matches...</li>
          ) : null}
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.type}-${suggestion.value}-${index}`} role="option" aria-selected={activeIndex === index}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition",
                  activeIndex === index ? "bg-muted" : "hover:bg-muted/70"
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => applySuggestion(suggestion)}
              >
                <SuggestionTypeBadge type={suggestion.type} />
                <span className="min-w-0 truncate">{suggestion.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function SuggestionTypeBadge({ type }: { type: string }) {
  const label =
    type === "client"
      ? "Client"
      : type === "industry"
        ? "Industry"
        : type === "platform"
          ? "Platform"
          : type === "category"
            ? "Category"
            : type === "deck"
              ? "Deck"
              : "Slide";

  return (
    <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
      {label}
    </span>
  );
}
