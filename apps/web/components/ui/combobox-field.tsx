"use client";

import { useEffect, useRef, useState } from "react";
import { HelpCircle, X } from "lucide-react";

interface ComboboxFieldProps {
  label: string;
  value: string;
  suggestions: string[];
  onChange: (value: string) => void;
  placeholder?: string;
  tooltip?: string;
}

export function ComboboxField({ label, value, suggestions, onChange, placeholder, tooltip }: ComboboxFieldProps) {
  const [inputValue, setInputValue] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const filtered = inputValue.trim()
    ? suggestions.filter((s) => s.toLowerCase().includes(inputValue.toLowerCase()) && s !== value)
    : suggestions.filter((s) => s !== value);

  const commit = (val: string) => {
    const trimmed = val.trim();
    onChange(trimmed);
    setInputValue(trimmed);
    setOpen(false);
    setHighlightIndex(-1);
  };

  const clear = () => {
    onChange("");
    setInputValue("");
    inputRef.current?.focus();
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        if (inputValue !== value) {
          commit(inputValue);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [inputValue, value]);

  return (
    <label className="space-y-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
        {label}
        {tooltip && (
          <span className="group relative">
            <HelpCircle className="h-3 w-3 cursor-help text-muted-foreground/50" />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-52 -translate-x-1/2 rounded-md bg-foreground px-3 py-2 text-xs font-normal normal-case leading-relaxed text-background opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {tooltip}
            </span>
          </span>
        )}
      </span>
      <div ref={containerRef} className="relative">
        <div className="relative flex items-center">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            placeholder={placeholder}
            onChange={(e) => {
              setInputValue(e.target.value);
              setOpen(true);
              setHighlightIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setHighlightIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setHighlightIndex((i) => Math.max(i - 1, -1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (highlightIndex >= 0 && filtered[highlightIndex]) {
                  commit(filtered[highlightIndex]);
                } else {
                  commit(inputValue);
                }
              } else if (e.key === "Escape") {
                setOpen(false);
                setInputValue(value);
              }
            }}
            className="h-9 w-full rounded-md border border-border bg-surface px-3 pr-8 text-sm shadow-control outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-foreground/10"
          />
          {value && (
            <button
              type="button"
              onClick={clear}
              className="absolute right-2 flex h-4 w-4 items-center justify-center rounded-full bg-muted-foreground/20 text-muted-foreground hover:bg-muted-foreground/40"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          )}
        </div>

        {open && filtered.length > 0 && (
          <div className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-border bg-surface shadow-lg">
            {filtered.slice(0, 12).map((suggestion, index) => (
              <button
                key={suggestion}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commit(suggestion)}
                className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors ${
                  index === highlightIndex ? "bg-muted text-foreground" : "text-foreground hover:bg-muted/50"
                }`}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </label>
  );
}

interface TagInputFieldProps {
  label: string;
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  tooltip?: string;
}

export function TagInputField({ label, tags, suggestions, onChange, placeholder, tooltip }: TagInputFieldProps) {
  const [inputValue, setInputValue] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = inputValue.trim()
    ? suggestions.filter(
        (s) => s.toLowerCase().includes(inputValue.toLowerCase()) && !tags.includes(s)
      )
    : suggestions.filter((s) => !tags.includes(s));

  const addTag = (tag: string) => {
    const trimmed = tag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInputValue("");
    setOpen(false);
    setHighlightIndex(-1);
    inputRef.current?.focus();
  };

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        if (inputValue.trim()) {
          addTag(inputValue);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [inputValue, tags]);

  return (
    <label className="space-y-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
        {label}
        {tooltip && (
          <span className="group relative">
            <HelpCircle className="h-3 w-3 cursor-help text-muted-foreground/50" />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-52 -translate-x-1/2 rounded-md bg-foreground px-3 py-2 text-xs font-normal normal-case leading-relaxed text-background opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              {tooltip}
            </span>
          </span>
        )}
      </span>
      <div ref={containerRef} className="relative">
        <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1.5 shadow-control transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-foreground/10">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="flex h-3.5 w-3.5 items-center justify-center rounded-full hover:bg-muted-foreground/20"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            placeholder={tags.length === 0 ? placeholder : ""}
            onChange={(e) => {
              setInputValue(e.target.value);
              setOpen(true);
              setHighlightIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setHighlightIndex((i) => Math.min(i + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setHighlightIndex((i) => Math.max(i - 1, -1));
              } else if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                if (highlightIndex >= 0 && filtered[highlightIndex]) {
                  addTag(filtered[highlightIndex]);
                } else if (inputValue.trim()) {
                  addTag(inputValue);
                }
              } else if (e.key === "Backspace" && !inputValue && tags.length > 0) {
                removeTag(tags[tags.length - 1]);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            className="min-w-[80px] flex-1 border-0 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground/50"
          />
        </div>

        {open && filtered.length > 0 && (
          <div className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-border bg-surface shadow-lg">
            {filtered.slice(0, 12).map((suggestion, index) => (
              <button
                key={suggestion}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addTag(suggestion)}
                className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors ${
                  index === highlightIndex ? "bg-muted text-foreground" : "text-foreground hover:bg-muted/50"
                }`}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    </label>
  );
}
