import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isHeroPastNavbarBoundary, resolveNavbarAppearanceMode } from './navbarScroll';

describe('resolveNavbarAppearanceMode', () => {
  it('uses transparent hero overlay on home page at top', () => {
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: true, scrolled: false, mobileMenuOpen: false }),
      'hero-transparent'
    );
  });

  it('transitions to solid light background on home page after scrolling past hero', () => {
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: true, scrolled: true, mobileMenuOpen: false }),
      'solid-scrolled'
    );
  });

  it('always uses mobile-menu mode when mobile drawer is open', () => {
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: true, scrolled: false, mobileMenuOpen: true }),
      'mobile-menu'
    );
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: true, scrolled: true, mobileMenuOpen: true }),
      'mobile-menu'
    );
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: false, scrolled: false, mobileMenuOpen: true }),
      'mobile-menu'
    );
  });

  it('keeps secondary pages on light navbar at top and solid navbar when scrolled', () => {
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: false, scrolled: false, mobileMenuOpen: false }),
      'secondary-top'
    );
    assert.equal(
      resolveNavbarAppearanceMode({ isHome: false, scrolled: true, mobileMenuOpen: false }),
      'solid-scrolled'
    );
  });
});

describe('isHeroPastNavbarBoundary', () => {
  it('stays transparent at top of hero and while scrolling through hero slideshow', () => {
    assert.equal(isHeroPastNavbarBoundary({ top: 0, bottom: 900 }, 88), false);
    assert.equal(isHeroPastNavbarBoundary({ top: -350, bottom: 550 }, 88), false);
    assert.equal(isHeroPastNavbarBoundary({ top: -780, bottom: 120 }, 88), false);
  });

  it('switches to solid once hero bottom passes the navbar boundary', () => {
    assert.equal(isHeroPastNavbarBoundary({ top: -812, bottom: 88 }, 88), true);
    assert.equal(isHeroPastNavbarBoundary({ top: -950, bottom: -50 }, 88), true);
  });

  it('returns to transparent mode when scrolled back up into hero or to top', () => {
    assert.equal(isHeroPastNavbarBoundary({ top: -700, bottom: 200 }, 88), false);
    assert.equal(isHeroPastNavbarBoundary({ top: 0, bottom: 900 }, 88), false);
  });
});
