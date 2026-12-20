import {useCallback, useEffect, useState} from 'react';

interface RemoteNavOptions {
  enabled?: boolean;
  onBack?: () => void;
  onChannelUp?: () => void;
  onChannelDown?: () => void;
  onPlayPause?: () => void;
  onNumberKey?: (digit: string) => void;
}

export function useRemoteNavigation(options: RemoteNavOptions = {}) {
  const {
    enabled = true,
    onBack,
    onChannelUp,
    onChannelDown,
    onPlayPause,
    onNumberKey,
  } = options;

  const [lastKeyLabel, setLastKeyLabel] = useState<string | null>(null);

  const moveFocus = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>('[data-tv-focusable="true"]')
    ).filter((el) => {
      if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    if (candidates.length === 0) return;

    const active = document.activeElement as HTMLElement | null;
    const currentIndex = active ? candidates.indexOf(active) : -1;

    if (currentIndex === -1) {
      candidates[0].focus({preventScroll: false});
      candidates[0].scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'});
      return;
    }

    const currentRect = candidates[currentIndex].getBoundingClientRect();
    const cx = currentRect.left + currentRect.width / 2;
    const cy = currentRect.top + currentRect.height / 2;

    let bestEl: HTMLElement | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const candidate of candidates) {
      if (candidate === candidates[currentIndex]) continue;
      const r = candidate.getBoundingClientRect();
      const nx = r.left + r.width / 2;
      const ny = r.top + r.height / 2;
      const dx = nx - cx;
      const dy = ny - cy;

      let isValidDirection = false;
      let primaryDist = 0;
      let crossDist = 0;

      if (direction === 'right') {
        isValidDirection = dx > 12;
        primaryDist = dx;
        crossDist = Math.abs(dy);
      } else if (direction === 'left') {
        isValidDirection = dx < -12;
        primaryDist = -dx;
        crossDist = Math.abs(dy);
      } else if (direction === 'down') {
        isValidDirection = dy > 12;
        primaryDist = dy;
        crossDist = Math.abs(dx);
      } else if (direction === 'up') {
        isValidDirection = dy < -12;
        primaryDist = -dy;
        crossDist = Math.abs(dx);
      }

      if (!isValidDirection) continue;

      // Strongly favor elements aligned along the movement axis
      const score = primaryDist + crossDist * 2.4;
      if (score < bestScore) {
        bestScore = score;
        bestEl = candidate;
      }
    }

    if (bestEl) {
      bestEl.focus({preventScroll: true});
      bestEl.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: 'smooth'});
    }
  }, []);

  const activateFocused = useCallback(() => {
    const active = document.activeElement as HTMLElement | null;
    if (active && active.getAttribute('data-tv-focusable') === 'true') {
      active.click();
    } else {
      const first = document.querySelector<HTMLElement>('[data-tv-focusable="true"]');
      first?.focus();
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTyping)) {
        if (onBack) {
          e.preventDefault();
          setLastKeyLabel('BACK');
          onBack();
        }
        return;
      }

      if (isTyping) return;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          setLastKeyLabel('D-PAD UP');
          moveFocus('up');
          break;
        case 'ArrowDown':
          e.preventDefault();
          setLastKeyLabel('D-PAD DOWN');
          moveFocus('down');
          break;
        case 'ArrowLeft':
          e.preventDefault();
          setLastKeyLabel('D-PAD LEFT');
          moveFocus('left');
          break;
        case 'ArrowRight':
          e.preventDefault();
          setLastKeyLabel('D-PAD RIGHT');
          moveFocus('right');
          break;
        case 'Enter':
          if (
            document.activeElement &&
            document.activeElement.getAttribute('data-tv-focusable') === 'true' &&
            document.activeElement.tagName !== 'BUTTON' &&
            document.activeElement.tagName !== 'A'
          ) {
            e.preventDefault();
            setLastKeyLabel('OK');
            activateFocused();
          }
          break;
        case 'PageUp':
        case 'ChannelUp':
          if (onChannelUp) {
            e.preventDefault();
            setLastKeyLabel('CH +');
            onChannelUp();
          }
          break;
        case 'PageDown':
        case 'ChannelDown':
          if (onChannelDown) {
            e.preventDefault();
            setLastKeyLabel('CH -');
            onChannelDown();
          }
          break;
        case 'MediaPlayPause':
        case ' ':
          if (onPlayPause) {
            e.preventDefault();
            setLastKeyLabel('PLAY / PAUSE');
            onPlayPause();
          }
          break;
        default:
          if (/^[0-9]$/.test(e.key) && onNumberKey) {
            setLastKeyLabel(`CH ${e.key}`);
            onNumberKey(e.key);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, moveFocus, activateFocused, onBack, onChannelUp, onChannelDown, onPlayPause, onNumberKey]);

  return {moveFocus, activateFocused, lastKeyLabel};
}
