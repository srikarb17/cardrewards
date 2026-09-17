import { describe, it, expect } from 'vitest';
import { sortRedemptionOptions } from './redemptionSort';
import type { RedemptionOption, ValueType } from '@/data/redemptions';

function opt(method: string, valuePerPoint: number, valueType: ValueType): RedemptionOption {
  return {
    method,
    description: method,
    valuePerPoint,
    officialVpp: valueType === 'verified' ? valuePerPoint : null,
    estimatedVpp: valuePerPoint,
    valueType,
    confidence: valueType === 'verified' ? 'high' : 'low',
    sourceUrl: '',
    sourceLabel: 'test',
    conditions: [],
    icon: 'gift',
  };
}

const order = (opts: RedemptionOption[]) => sortRedemptionOptions(opts).map(o => o.method);

describe('sortRedemptionOptions', () => {
  it('puts unavailable options last even when their value is high', () => {
    expect(order([
      opt('paused', 2.0, 'unavailable'),
      opt('verified', 0.4, 'verified'),
    ])).toEqual(['verified', 'paused']);
  });

  it('keeps a verified option above an unverified one with a higher modelled value', () => {
    expect(order([
      opt('modelled', 1.0, 'needs_verification'),
      opt('statement', 0.4, 'verified'),
    ])).toEqual(['statement', 'modelled']);
  });

  it('prefers the verified option when values are comparable', () => {
    expect(order([
      opt('estimated', 0.52, 'estimated'),
      opt('verified', 0.5, 'verified'),
    ])).toEqual(['verified', 'estimated']);
  });

  it('still ranks a clearly higher-value estimate above a low verified rate', () => {
    expect(order([
      opt('verified-low', 0.2, 'verified'),
      opt('transfer', 1.3, 'estimated'),
    ])).toEqual(['transfer', 'verified-low']);
  });

  it('orders by value among options of the same trust level', () => {
    expect(order([
      opt('low', 0.2, 'verified'),
      opt('high', 1.0, 'verified'),
      opt('mid', 0.5, 'verified'),
    ])).toEqual(['high', 'mid', 'low']);
  });

  it('does not mutate the input array', () => {
    const input = [opt('a', 0.2, 'verified'), opt('b', 1.0, 'verified')];
    sortRedemptionOptions(input);
    expect(input.map(o => o.method)).toEqual(['a', 'b']);
  });
});
