// Airtel Axis preferred partners on the Spend page: payment choice and wallet destination.
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SpendFlow from '@/pages/SpendFlow';

async function setup(query: string, pick: RegExp) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/spend']}><SpendFlow /></MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText('Spend amount in rupees'), { target: { value: '1000' } });
  fireEvent.change(screen.getByPlaceholderText(/Try Swiggy/), { target: { value: query } });
  const opt = (await screen.findAllByRole("option", {}, { timeout: 3000 })).find((o) => pick.test(o.querySelector("span")?.textContent ?? ""))!;
  fireEvent.mouseDown(opt);
}

describe('preferred-partner payment choice', { timeout: 40000 }, () => {
  beforeEach(() => localStorage.clear());

  it('District offers Card online and UPI, hides In-store, defaults to Card online with the assumption shown', async () => {
    await setup('district', /District Movies/);
    const group = await screen.findByRole('group', { name: 'Payment method' });
    expect(within(group).getByRole('button', { name: 'Card online' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(group).getByRole('button', { name: 'UPI' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'In-store' })).toBeNull();
    expect(screen.getByText(/Assumed: card payment in the app or website/)).toBeTruthy();
  });

  it('top result shows District wallet and ₹0 statement cashback, then UPI falls back', async () => {
    await setup('district', /District Movies/);
    const dest = await screen.findByTestId('top-reward-destination', {}, { timeout: 15000 });
    expect(dest.textContent).toMatch(/Credited to: District wallet/);
    expect(dest.textContent).toMatch(/Statement cashback on this spend: ₹0/);
    expect(screen.getAllByText(/partner wallet value back/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'UPI' }));
    expect(screen.queryByTestId('top-reward-destination')).toBeNull();
  });

  for (const [q, pick, wallet] of [['zomato', /^Zomato$/, 'Zomato wallet'], ['blinkit', /^Blinkit$/, 'Blinkit wallet']] as const) {
    it(`${q} top result shows ${wallet}`, async () => {
      await setup(q, pick);
      expect((await screen.findByTestId('top-reward-destination', {}, { timeout: 15000 })).textContent).toMatch(new RegExp(wallet));
      expect(screen.queryByRole('button', { name: 'In-store' })).toBeNull();
    });
  }
});
