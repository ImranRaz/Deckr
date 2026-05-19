export type AdminSlideFilter = "all" | "needs_review" | "draft" | "approved";

export type AdminUrlState = {
  deckId: string;
  slideId: string;
  viewDeck: boolean;
  filter: AdminSlideFilter;
};

export function parseAdminUrl(searchParams: URLSearchParams): AdminUrlState {
  const filterParam = searchParams.get("filter");
  const filter: AdminSlideFilter =
    filterParam === "needs_review" || filterParam === "draft" || filterParam === "approved"
      ? filterParam
      : "all";

  return {
    deckId: searchParams.get("deck") ?? "",
    slideId: searchParams.get("slide") ?? "",
    viewDeck: searchParams.get("view") === "deck",
    filter
  };
}

/** Deep link to a single slide in the admin metadata editor. */
export function buildAdminSlideUrl(deckId: string, slideId: string, filter: AdminSlideFilter = "all"): string {
  return buildAdminUrl({ deckId, slideId, viewDeck: false, filter });
}

export function buildAdminUrl(state: AdminUrlState): string {
  const params = new URLSearchParams();
  if (!state.deckId) {
    return "/admin";
  }
  params.set("deck", state.deckId);
  if (state.viewDeck && !state.slideId) {
    params.set("view", "deck");
  } else if (state.slideId) {
    params.set("slide", state.slideId);
  }
  if (state.filter !== "all") {
    params.set("filter", state.filter);
  }
  return `/admin?${params.toString()}`;
}

export function adminUrlsEqual(a: string, b: string): boolean {
  if (a === b) return true;
  try {
    const base = "https://deckr.local";
    const urlA = new URL(a.startsWith("/") ? `${base}${a}` : a);
    const urlB = new URL(b.startsWith("/") ? `${base}${b}` : b);
    return urlA.pathname === urlB.pathname && urlA.search === urlB.search;
  } catch {
    return false;
  }
}
