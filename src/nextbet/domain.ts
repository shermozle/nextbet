export interface Selection { id: string; name: string; odds: number; outcome: 'won' | 'lost' | 'void' }
export interface Market { id: string; sport: string; league: string; title: string; subtitle: string; startsAt: string; status: 'open' | 'resulted'; result: string; selections: Selection[]; featured?: boolean }
export interface Leg { marketId: string; selectionId: string; title: string; name: string; odds: number }
export interface Bet { id: string; placedAt: string; stake: number; type: 'single' | 'multi'; legs: Leg[]; odds: number; status: 'pending' | 'won' | 'lost' | 'void'; payout: number; settledAt?: string }
export interface Transaction { id: string; type: 'deposit' | 'stake' | 'payout'; amount: number; at: string; description: string }
export interface Customer { id: string; name: string; email: string; verified: boolean; createdAt: string; depositLimit: number; marketingConsent: boolean; promoCode: string; balance: number; transactions: Transaction[]; bets: Bet[] }
export const money = (n: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(n);
export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function combinedOdds(legs: Leg[]) { return round(legs.reduce((n, l) => n * l.odds, 1)); }
export function validateBet(customer: Customer | null, legs: Leg[], stake: number, markets: Market[]): string | null {
  if (!customer) return 'Join or log in to place your bet.';
  if (!customer.verified) return 'Complete identity verification before placing a bet.';
  if (!legs.length) return 'Choose a selection first.';
  if (!Number.isFinite(stake) || stake < 1 || stake > 1000) return 'Enter a stake between $1 and $1,000.';
  if (customer.balance < stake) return 'Not enough funds. Add a deposit to continue.';
  if (new Set(legs.map(l => l.marketId)).size !== legs.length) return 'Choose one selection per market for this multi.';
  for (const leg of legs) {
    const market = markets.find(m => m.id === leg.marketId);
    const selection = market?.selections.find(s => s.id === leg.selectionId);
    if (!market || market.status !== 'open') return 'A market has closed. Remove that selection to continue.';
    if (!selection || selection.odds !== leg.odds) return 'Odds have changed. Select the market again.';
  }
  return null;
}
export function settleBet(bet: Bet, markets: Market[], at: string): Bet {
  if (bet.status !== 'pending') return bet;
  const legs = bet.legs.map(l => ({ leg: l, market: markets.find(m => m.id === l.marketId) }));
  if (legs.some(l => !l.market || l.market.status !== 'resulted')) return bet;
  const outcomes = legs.map(({ leg, market }) => market!.selections.find(s => s.id === leg.selectionId)?.outcome);
  if (outcomes.some(o => !o)) return bet;
  const status = outcomes.includes('lost') ? 'lost' : outcomes.every(o => o === 'void') ? 'void' : 'won';
  // Honour the accepted quote; only reprice when a void leg is removed.
  const settledOdds = outcomes.includes('void')
    ? round(legs.reduce((v, { leg }, i) => v * (outcomes[i] === 'void' ? 1 : leg.odds), 1))
    : bet.odds;
  return { ...bet, status, payout: status === 'lost' ? 0 : round(bet.stake * settledOdds), settledAt: at };
}
export function settleCustomer(customer: Customer, markets: Market[], at: string) {
  const settled: Bet[] = [];
  const bets = customer.bets.map(b => { const next = settleBet(b, markets, at); if (next !== b) settled.push(next); return next; });
  const credits: Transaction[] = settled.filter(b => b.payout > 0).map(b => ({ id: `payout-${b.id}`, type: 'payout', amount: b.payout, at, description: `${b.status === 'void' ? 'Refund' : 'Return'} · ${b.legs.map(l => l.name).join(' + ')}` }));
  return { customer: { ...customer, bets, balance: round(customer.balance + credits.reduce((n, t) => n + t.amount, 0)), transactions: [...credits, ...customer.transactions] }, settled };
}
