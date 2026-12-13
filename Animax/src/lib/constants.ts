/** App-wide constants. */

export const SITE_NAME = "Animax";
export const SITE_TAGLINE = "Every episode. One place.";

/** MegaPlay language variants (the only documented playback parameter). */
export const PLAYBACK_LANGS: { code: "sub" | "dub"; label: string }[] = [
  { code: "sub", label: "Subbed" },
  { code: "dub", label: "Dubbed" },
];

export interface NavItem {
  href: string;
  label: string;
  /** Icon key resolved by the Header. */
  icon?: "home" | "film" | "tv" | "anime" | "grid";
  match?: (pathname: string) => boolean;
}

/** Primary navigation. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/movies", label: "Movies", icon: "film" },
  { href: "/anime", label: "Series", icon: "anime" },
  { href: "/genres", label: "Genres", icon: "grid" },
];

/** Secondary destinations shown as compact icon links in the header. */
export const LIBRARY_NAV_ITEMS: NavItem[] = [
  { href: "/watchlist", label: "My List" },
  { href: "/continue-watching", label: "Continue" },
  { href: "/recently-watched", label: "History" },
];
