import { usePathname, useSearchParams } from "next/navigation";

/**
 * Pure route matcher — no hooks, safe to call from any render.
 *
 * - Compares `pathname` to the href base (exact for `/`, prefix otherwise).
 * - Matches query params exactly, or `*` to require the param to exist.
 * - Anchored links (e.g. `#discussions`) never match.
 */
export function matchesHref(
  pathname: string,
  searchParams: URLSearchParams,
  href: string,
): boolean {
  if (href.includes("#")) return false;
  const [base, query] = href.split("?");
  if (pathname !== base && !(base !== "/" && pathname.startsWith(base)))
    return false;
  if (!query) return searchParams.toString() === "";
  const hrefParams = new URLSearchParams(query);
  for (const [key, value] of hrefParams.entries()) {
    if (value === "*") {
      if (!searchParams.has(key)) return false;
    } else if (searchParams.get(key) !== value) {
      return false;
    }
  }
  return true;
}

/**
 * Hook form — call once at the top level of a component.
 * Prefer `matchesHref` when you already have `pathname`/`searchParams` in scope.
 */
export function useMatchedParams(href: string): boolean {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return matchesHref(pathname, searchParams, href);
}
