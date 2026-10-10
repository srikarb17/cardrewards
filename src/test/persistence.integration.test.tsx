import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, renderHook, act, cleanup } from '@testing-library/react';
import { allCards } from '@/data/cards';
import { useOwnedCards } from '@/hooks/useOwnedCards';
import ThemeToggle from '@/components/ThemeToggle';

const SECRET = '35000';
function storageContains(v: string) {
  for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) {
    const k = s.key(i)!; if (k.includes(v) || (s.getItem(k) ?? '').includes(v)) return true;
  }
  return document.cookie.includes(v);
}

describe('preference persistence across remounts', () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); cleanup(); document.documentElement.classList.remove('dark'); });

  it('owned cards selected through app state are restored after remount', () => {
    const first = renderHook(() => useOwnedCards(allCards, false));
    act(() => { first.result.current.toggle('axis-cashback'); first.result.current.toggle('sbi-cashback'); });
    first.unmount();
    const second = renderHook(() => useOwnedCards(allCards, false));
    expect(Array.from(second.result.current.ownedIds).sort()).toEqual(['axis-cashback', 'sbi-cashback']);
    expect(storageContains(SECRET)).toBe(false);
  });

  it('theme chosen with the toggle control is restored after remount', () => {
    localStorage.setItem('theme', 'light');
    const a = render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    a.unmount();
    document.documentElement.classList.remove('dark');
    render(<ThemeToggle />);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(storageContains(SECRET)).toBe(false);
  });
});
