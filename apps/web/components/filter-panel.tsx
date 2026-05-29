"use client";

import { useRef, useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";

import type { AssetFacets } from "@/lib/types";

export interface ActiveFilters {
  clients: string[];
  industries: string[];
  platforms: string[];
  domains: string[];
  taxonomyCategories: string[];
  slideTypes: string[];
  solutionPlanLayers: string[];
  archetypes: string[];
  approvalStatus: string;
  needsReview: boolean | null;
}

export const EMPTY_FILTERS: ActiveFilters = {
  clients: [],
  industries: [],
  platforms: [],
  domains: [],
  taxonomyCategories: [],
  slideTypes: [],
  solutionPlanLayers: [],
  archetypes: [],
  approvalStatus: "",
  needsReview: null,
};

export function countActiveFilters(filters: ActiveFilters): number {
  let count = 0;
  count += filters.clients.length;
  count += filters.industries.length;
  count += filters.platforms.length;
  count += filters.domains.length;
  count += filters.taxonomyCategories.length;
  count += filters.slideTypes.length;
  count += filters.solutionPlanLayers.length;
  count += filters.archetypes.length;
  if (filters.approvalStatus) count += 1;
  if (filters.needsReview != null) count += 1;
  return count;
}

const SOLUTION_PLAN_LAYERS = [
  "Vision",
  "Capabilities and Benefits",
  "Business & Solution Architectures",
  "Solution Components and Scope",
  "Effort Estimates and Assumptions",
  "Methodology and Tools",
  "Delivery Approach and Schedule",
  "Governance, Roles and Responsibilities",
  "Resource Plan",
  "Price and Commercial Offer",
];

const APPROVAL_STATUSES = ["Draft", "Approved", "Restricted", "Retired"];

interface FilterPanelProps {
  open: boolean;
  facets: AssetFacets;
  filters: ActiveFilters;
  resultCount: number;
  onChange: (filters: ActiveFilters) => void;
  onClose: () => void;
}

export function FilterPanel({ open, facets, filters, resultCount, onChange, onClose }: FilterPanelProps) {
  const activeCount = countActiveFilters(filters);

  const toggleChip = (key: keyof ActiveFilters, value: string) => {
    const current = filters[key] as string[];
    const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
    onChange({ ...filters, [key]: next });
  };

  const setStatus = (value: string) => {
    onChange({ ...filters, approvalStatus: filters.approvalStatus === value ? "" : value });
  };

  const toggleNeedsReview = () => {
    onChange({ ...filters, needsReview: filters.needsReview === true ? null : true });
  };

  const clearAll = () => onChange(EMPTY_FILTERS);

  return (
    <div
      className={`shrink-0 overflow-hidden transition-[width,border-color] duration-300 ease-in-out ${
        open ? "w-72 border-r border-border" : "w-0 border-r border-transparent"
      }`}
    >
      <div className="flex h-full w-72 flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Filters</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
              {resultCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable filter sections */}
        <div className="flex-1 overflow-y-auto px-4 py-2">
          <SearchFilterSection
            title="Client"
            values={facets.clients}
            selected={filters.clients}
            onToggle={(v) => toggleChip("clients", v)}
            placeholder="Search clients..."
          />
          <SearchFilterSection
            title="Industry"
            values={facets.industries}
            selected={filters.industries}
            onToggle={(v) => toggleChip("industries", v)}
            placeholder="Search industries..."
          />
          <SearchFilterSection
            title="Platform"
            values={facets.platforms}
            selected={filters.platforms}
            onToggle={(v) => toggleChip("platforms", v)}
            placeholder="Search platforms..."
          />
          <SearchFilterSection
            title="Domain"
            values={facets.domains}
            selected={filters.domains}
            onToggle={(v) => toggleChip("domains", v)}
            placeholder="Search domains..."
          />
          <SearchFilterSection
            title="Category"
            values={facets.taxonomyCategories}
            selected={filters.taxonomyCategories}
            onToggle={(v) => toggleChip("taxonomyCategories", v)}
            placeholder="Search categories..."
          />
          <SearchFilterSection
            title="Slide Type"
            values={facets.slideTypes}
            selected={filters.slideTypes}
            onToggle={(v) => toggleChip("slideTypes", v)}
            placeholder="Search slide types..."
          />
          <SearchFilterSection
            title="Solution Plan Layer"
            values={SOLUTION_PLAN_LAYERS}
            selected={filters.solutionPlanLayers}
            onToggle={(v) => toggleChip("solutionPlanLayers", v)}
            placeholder="Search layers..."
          />
          <SearchFilterSection
            title="Archetype"
            values={facets.archetypes}
            selected={filters.archetypes}
            onToggle={(v) => toggleChip("archetypes", v)}
            placeholder="Search archetypes..."
          />

          {/* Status — single select */}
          <div className="border-b border-border/50 py-3">
            <div className="mb-2 text-xs font-medium uppercase text-muted-foreground">Status</div>
            <div className="flex flex-wrap gap-1.5">
              {APPROVAL_STATUSES.map((s) => (
                <ChipButton
                  key={s}
                  label={s}
                  active={filters.approvalStatus === s}
                  onClick={() => setStatus(s)}
                />
              ))}
            </div>
          </div>

          {/* Needs Review — toggle */}
          <div className="py-3">
            <button
              type="button"
              onClick={toggleNeedsReview}
              className={`flex w-full items-center justify-between rounded-full border px-3 py-2 text-xs font-medium transition-colors ${
                filters.needsReview === true
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-surface text-muted-foreground hover:border-foreground/40 hover:text-foreground"
              }`}
            >
              Needs review only
              {filters.needsReview === true && <X className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SearchFilterSection({
  title,
  values,
  selected,
  onToggle,
  placeholder,
}: {
  title: string;
  values: string[];
  selected: string[];
  onToggle: (value: string) => void;
  placeholder: string;
}) {
  const [expanded, setExpanded] = useState(true);
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  if (values.length === 0 && selected.length === 0) return null;

  const unselected = values.filter((v) => !selected.includes(v));
  const filtered = search
    ? unselected.filter((v) => v.toLowerCase().includes(search.toLowerCase()))
    : unselected;

  return (
    <div className="border-b border-border/50 py-3">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="mb-2 flex w-full items-center justify-between text-xs font-medium uppercase text-muted-foreground"
      >
        <span className="flex items-center gap-1.5">
          {title}
          {selected.length > 0 && (
            <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">
              {selected.length}
            </span>
          )}
        </span>
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
      </button>

      {expanded && (
        <div ref={containerRef}>
          {/* Selected tags */}
          {selected.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1">
              {selected.map((value) => (
                <span
                  key={value}
                  className="inline-flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-medium text-background"
                >
                  {value}
                  <button
                    type="button"
                    onClick={() => onToggle(value)}
                    className="flex h-3 w-3 items-center justify-center rounded-full hover:bg-background/20"
                  >
                    <X className="h-2 w-2" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground/50" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder={placeholder}
              className="h-8 w-full rounded-md border border-border bg-surface pl-8 pr-2 text-xs outline-none placeholder:text-muted-foreground/50 focus:border-accent focus:ring-1 focus:ring-foreground/10"
            />

            {/* Dropdown */}
            {dropdownOpen && filtered.length > 0 && (
              <div className="absolute z-50 mt-1 max-h-36 w-full overflow-y-auto rounded-md border border-border bg-surface shadow-lg">
                {filtered.slice(0, 10).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onToggle(value);
                      setSearch("");
                      setDropdownOpen(false);
                    }}
                    className="flex w-full items-center px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-muted"
                  >
                    {value}
                  </button>
                ))}
                {filtered.length > 10 && (
                  <div className="px-3 py-1.5 text-[10px] text-muted-foreground">
                    +{filtered.length - 10} more — type to narrow
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ChipButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-surface text-muted-foreground hover:border-foreground/40 hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}
