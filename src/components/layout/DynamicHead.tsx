'use client';

import { useEffect } from 'react';

/**
 * DynamicHead ensures no legacy or competing favicon links persist in the DOM,
 * keeping the Admin Panel icon or transparent /logo.png fallback authoritative.
 */
export default function DynamicHead() {
  useEffect(() => {
    const conflictingLinks = document.head.querySelectorAll(
      'link[data-brand-favicon="true"], link[href*="/favicon.ico"], link[href*="/icon.png"], link[href*="/icon.jpeg"], link[href*="/apple-touch-icon.png"]'
    );
    conflictingLinks.forEach((link) => link.remove());
  }, []);

  return null;
}
