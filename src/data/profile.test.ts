/**
 * プロフィールのデータのテスト
 */
import { describe, expect, test } from 'vitest';
import { mainLinks, otherLinks, supportLinks } from './profile';

describe('リンク', () => {
  test('すべて https で始まり、重複しない', () => {
    const urls = [...mainLinks, ...otherLinks, ...supportLinks].map(({ url }) => url);
    for (const url of urls) expect(new URL(url).protocol).toBe('https:');
    expect(new Set(urls).size).toBe(urls.length);
  });
});
