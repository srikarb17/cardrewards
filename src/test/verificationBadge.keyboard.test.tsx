import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CardDataVerification from '@/components/CardDataVerification';
import { allCards } from '@/data/cards';
import { getCardVerification } from '@/lib/resultVerification';

describe('14. keyboard access to badges and evidence panels', () => {
  it('opens and closes the evidence panel with the keyboard, and shows Unverified advice', async () => {
    const card = allCards.find((c) => c.id === 'axis-magnus')!;
    const verification = getCardVerification(card, { calculationDate: new Date('2026-10-10T12:00:00Z') });
    render(<CardDataVerification card={card} verification={verification} />);
    const user = userEvent.setup();
    const badge = screen.getByRole('button', { name: /Data status: Unverified/ });
    expect(screen.getByText('Confirm this benefit with the issuer before relying on it.')).toBeTruthy();
    await user.tab();
    expect(document.activeElement).toBe(badge);
    expect(badge.getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{Enter}');
    expect(badge.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('SpendSmart has not yet completed field-by-field source verification for this card.')).toBeTruthy();
    await user.keyboard(' ');
    expect(badge.getAttribute('aria-expanded')).toBe('false');
  });
});
