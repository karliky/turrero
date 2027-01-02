import { describe, expect, test } from 'vitest';
import { mergeBookAssignments } from '../lib/book-assignments';

const first = { url: 'book-a', categories: ['Estrategia y empresa'] };
const second = { url: 'book-b', categories: ['Historia y biografías'] };

describe('book assignment synchronization', () => {
  test('adds new books without changing reviewed entries and is idempotent', () => {
    const merged = mergeBookAssignments([first], [second, first]);
    expect(merged).toEqual([first, second]);
    expect(mergeBookAssignments(merged, [first, second])).toEqual(merged);
  });
  test('rejects empty, unknown and duplicate categories', () => {
    for (const categories of [[], ['unknown'], ['Estrategia y empresa', 'Estrategia y empresa']]) {
      expect(() => mergeBookAssignments([], [{ ...first, categories }])).toThrow('Review book categories');
    }
  });
  test('does not overwrite reviewed classifications', () => {
    expect(() => mergeBookAssignments([first], [{ ...first, categories: second.categories }])).toThrow('differ');
  });
  test('does not silently drop reviewed books', () => {
    expect(() => mergeBookAssignments([first], [])).toThrow('missing');
  });
  test('rejects duplicate URLs', () => {
    expect(() => mergeBookAssignments([first, first], [first])).toThrow('Duplicate');
    expect(() => mergeBookAssignments([], [first, first])).toThrow('Duplicate');
  });
});
