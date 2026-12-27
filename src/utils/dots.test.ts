/**
 * ドット表現の計算ユーティリティのテスト
 */
import { describe, expect, test } from 'vitest';
import { EMPTY_DOT, computeLayout, isInside, pushAway, toDotScale } from './dots';

describe('toDotScale（画素の明るさからドットの大きさを決める）', () => {
  test('透明な画素は、顔の外側として扱う', () => {
    expect(toDotScale(1, 0)).toBe(EMPTY_DOT);
  });

  test('明るい画素ほど、大きな白いドットになる', () => {
    expect(toDotScale(0, 1)).toBe(0);
    expect(toDotScale(1, 1)).toBe(1);
    expect(toDotScale(0.6, 1)).toBeGreaterThan(toDotScale(0.4, 1));
  });
});

describe('computeLayout（顔を置く位置を決める）', () => {
  test('横長の画面では、顔が左側に収まり、右側の言葉と重ならない', () => {
    for (const [width, height] of [[844, 390], [1000, 999], [1360, 850], [2560, 1200]]) {
      const { x, y, size } = computeLayout(width, height, false);
      // 言葉は global.css の指定により、画面幅の約65%より右に収まる
      expect(x + size).toBeLessThan(width * 0.62);
      expect(y).toBeGreaterThanOrEqual(0);
      // 下端の名前とリンク（高さ約54px）にも重ならない
      expect(y + size).toBeLessThanOrEqual(height - 54);
    }
  });

  test('高さが足りない画面でも、顔の大きさは負の数にならない', () => {
    expect(computeLayout(800, 100, false).size).toBe(0);
  });

  test('縦長の画面では、顔が左右中央の上半分に収まる', () => {
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024]]) {
      const { x, y, size } = computeLayout(width, height, true);
      expect(x + size / 2).toBeCloseTo(width / 2);
      expect(y + size).toBeLessThan(height / 2);
    }
  });
});

describe('isInside（言葉のまわりの点を消す範囲）', () => {
  const words = { left: 100, top: 100, right: 200, bottom: 300 };

  test('言葉のすぐ外側も、濁点に見えないよう範囲に含める', () => {
    expect(isInside(95, 200, words, 12)).toBe(true);
  });

  test('離れた点は範囲に含めない', () => {
    expect(isInside(80, 200, words, 12)).toBe(false);
  });
});

describe('pushAway（ポインターからドットを逃がす）', () => {
  test('範囲の外にあるドットは動かない', () => {
    expect(pushAway(500, 0, 130, 26)).toEqual({ x: 0, y: 0 });
  });

  test('近くのドットは、ポインターから離れる向きに動く', () => {
    const shift = pushAway(10, 0, 130, 26);
    expect(shift.x).toBeGreaterThan(0);
    expect(shift.y).toBe(0);
  });

  test('ポインターと同じ位置でも、不正な数値にならない', () => {
    expect(pushAway(0, 0, 130, 26)).toEqual({ x: 0, y: 0 });
  });
});
