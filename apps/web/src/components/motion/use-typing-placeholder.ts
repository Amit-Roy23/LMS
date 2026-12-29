'use client';

import { useEffect, useState } from 'react';

/**
 * A search-box hint that types example searches one after another ("Search “Python”…").
 * Pauses while the box has text or focus; people who turn off motion see the plain hint.
 */
export function useTypingPlaceholder(examples: string[], fallback: string, paused: boolean): string {
  const [text, setText] = useState(fallback);
  const key = examples.join('|');

  useEffect(() => {
    if (paused || examples.length === 0) {
      setText(fallback);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let item = 0;
    let chars = 0;
    let deleting = false;
    let timer = 0;
    const step = () => {
      const word = `Search “${examples[item % examples.length]}”`;
      if (!deleting) {
        chars++;
        setText(word.slice(0, chars) + (chars < word.length ? '' : '…'));
        if (chars >= word.length) {
          deleting = true;
          timer = window.setTimeout(step, 1600);
          return;
        }
        timer = window.setTimeout(step, 55);
      } else {
        chars = Math.max(0, chars - 2);
        setText(word.slice(0, chars) || ' ');
        if (chars === 0) {
          deleting = false;
          item++;
          timer = window.setTimeout(step, 350);
          return;
        }
        timer = window.setTimeout(step, 25);
      }
    };
    timer = window.setTimeout(step, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallback, paused]);

  return text;
}
