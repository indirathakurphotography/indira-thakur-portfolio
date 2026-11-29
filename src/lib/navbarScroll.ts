export type NavbarAppearanceMode =
  | 'mobile-menu'
  | 'solid-scrolled'
  | 'hero-transparent'
  | 'secondary-top';

export interface NavbarModeInput {
  isHome: boolean;
  scrolled: boolean;
  mobileMenuOpen: boolean;
}

export function resolveNavbarAppearanceMode({
  isHome,
  scrolled,
  mobileMenuOpen,
}: NavbarModeInput): NavbarAppearanceMode {
  if (mobileMenuOpen) {
    return 'mobile-menu';
  }
  if (isHome && !scrolled) {
    return 'hero-transparent';
  }
  if (scrolled) {
    return 'solid-scrolled';
  }
  return 'secondary-top';
}

export function isHeroPastNavbarBoundary(
  heroRect: { top: number; bottom: number },
  navbarOffsetPx: number
): boolean {
  return heroRect.top < 0 && heroRect.bottom <= navbarOffsetPx;
}
