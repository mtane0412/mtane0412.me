/**
 * ドット表現の計算ユーティリティのテスト
 */
import { describe, expect, test } from 'vitest';
import { computeLayout, distanceTo, edgeFade, scatterGrains, starAppearance, toDensity } from './dots';

describe('toDensity（画素の明るさから粒の密度を決める）', () => {
  test('透明な画素と黒い画素には、粒を置かない', () => {
    expect(toDensity(1, 0)).toBe(0);
    expect(toDensity(0, 1)).toBe(0);
  });

  test('明るい画素ほど、粒が密になる', () => {
    expect(toDensity(1, 1)).toBe(1);
    expect(toDensity(0.6, 1)).toBeGreaterThan(toDensity(0.4, 1));
  });
});

describe('scatterGrains（顔の形に粒をまく）', () => {
  /** 左半分が黒、右半分が白の画像 */
  const halfWhite = (u: number) => (u < 0.5 ? 0 : 1);

  test('暗いところには粒を置かず、明るいところには敷き詰める', () => {
    const grains = scatterGrains(100, 100, halfWhite, Math.random);
    expect(grains.length).toBe(100 * 50);
    // 粒はマス目の中でずらすだけなので、暗い側へはみ出さない
    expect(grains.every(({ u }) => u >= 0.5 && u <= 1)).toBe(true);
  });

  test('中間の明るさでは、粒の数が明るさに比例する', () => {
    const grains = scatterGrains(100, 100, () => 0.3, Math.random);
    expect(grains.length / 100 ** 2).toBeCloseTo(0.3, 1);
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

describe('distanceTo（言葉のまわりを空けるための距離）', () => {
  const words = { left: 100, top: 100, right: 200, bottom: 300 };

  test('言葉の上では 0、外側では端からの距離になる', () => {
    expect(distanceTo(150, 200, words)).toBe(0);
    expect(distanceTo(90, 200, words)).toBe(10);
    expect(distanceTo(203, 304, words)).toBe(5);
  });
});

describe('edgeFade（画像の切れ目を闇に溶かす）', () => {
  test('中央はそのまま、端では消える', () => {
    expect(edgeFade(0.5, 0.5)).toBe(1);
    expect(edgeFade(0.5, 1)).toBe(0);
    expect(edgeFade(1, 0.5)).toBe(0);
  });
});

describe('starAppearance（星の大きさと明るさを決める）', () => {
  test('ほとんどの星は暗く、明るい星はわずかになる', () => {
    const stars = Array.from({ length: 1000 }, (_, index) => starAppearance(index / 1000));
    expect(stars.filter(({ brightness }) => brightness < 0.4).length).toBeGreaterThan(600);
    expect(stars.filter(({ brightness }) => brightness > 0.8).length).toBeLessThan(100);
  });
});
