import { describe, it, expect } from 'vitest';
import { mergeOwnedIds } from './mergeOwnedIds';

describe('mergeOwnedIds', () => {
  it('merges new ids into existing set without dropping existing ids', () => {
    const prev = new Set(['a', 'b', 'c']);
    const result = mergeOwnedIds(prev, ['d', 'e']);
    expect(Array.from(result).sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(result).not.toBe(prev);
  });

  it('returns the same reference when all incoming ids already present', () => {
    const prev = new Set(['a', 'b', 'c']);
    const result = mergeOwnedIds(prev, ['a', 'b']);
    expect(result).toBe(prev);
  });

  it('returns the same reference on empty incoming', () => {
    const prev = new Set(['a']);
    const result = mergeOwnedIds(prev, []);
    expect(result).toBe(prev);
  });

  it('handles duplicates in incoming without creating dupes (Set semantics)', () => {
    const prev = new Set(['a']);
    const result = mergeOwnedIds(prev, ['b', 'b', 'c', 'c', 'a']);
    expect(Array.from(result).sort()).toEqual(['a', 'b', 'c']);
    expect(result.size).toBe(3);
  });

  it('returns same reference when incoming is a subset even with duplicates', () => {
    const prev = new Set(['a', 'b']);
    const result = mergeOwnedIds(prev, ['a', 'a', 'b']);
    expect(result).toBe(prev);
  });

  it('merging into empty prev adds all unique incoming ids', () => {
    const prev = new Set<string>();
    const result = mergeOwnedIds(prev, ['x', 'y', 'x']);
    expect(Array.from(result).sort()).toEqual(['x', 'y']);
  });
});
