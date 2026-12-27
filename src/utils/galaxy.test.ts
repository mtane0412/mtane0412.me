/**
 * 銀河の配置の計算のテスト
 */
import { describe, expect, test } from 'vitest';
import { coalsack, northernCross, southernCross } from '../data/constellations';
import { computeLayout } from './dots';
import { computeGalaxy, galaxyDensity } from './galaxy';

const SCREENS: [number, number, boolean][] = [
  [1360, 850, false],
  [844, 390, false],
  [320, 568, true],
  [768, 1024, true],
];

describe('computeGalaxy（銀河の川と二つの十字を置く）', () => {
  test('北十字は川の上流（上）、南十字は下流（下）にあり、どの画面でも全部の星が収まる', () => {
    for (const [width, height, isPortrait] of SCREENS) {
      const { north, south } = computeGalaxy(computeLayout(width, height, isPortrait), isPortrait);
      expect(north).toHaveLength(northernCross.length);
      expect(south).toHaveLength(southernCross.length);
      for (const { x, y } of [...north, ...south]) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(height);
      }
      expect(Math.max(...north.map(({ y }) => y))).toBeLessThan(Math.min(...south.map(({ y }) => y)));
    }
  });

  test('北十字の長い軸（デネブからアルビレオ）は、本物の空と同じく川に沿う', () => {
    const { north, direction } = computeGalaxy(computeLayout(1360, 850, false), false);
    const deneb = north[0];
    const albireo = north[north.length - 1];
    const length = Math.hypot(albireo.x - deneb.x, albireo.y - deneb.y);
    expect((albireo.x - deneb.x) / length).toBeCloseTo(direction.x);
    expect((albireo.y - deneb.y) / length).toBeCloseTo(direction.y);
  });
});

describe('computeGalaxy（南十字のまわり）', () => {
  test('横長の低い画面でも、南十字は下端の名前から離れている', () => {
    // 名前の上端は画面の下から約53px。文字のまわりに空ける余白は12px
    for (const [width, height] of [[844, 390], [667, 375], [1360, 850]]) {
      const { south } = computeGalaxy(computeLayout(width, height, false), false);
      expect(Math.max(...south.map(({ y }) => y))).toBeLessThan(height - 53 - 12);
    }
  });

  test('石炭袋と南十字の位置関係は、本物の空と同じになる', () => {
    const { south, coalsack: hole } = computeGalaxy(computeLayout(1360, 850, false), false);
    const scale = hole.radius / coalsack.radius;
    expect(hole.x - south[0].x).toBeCloseTo((coalsack.x - southernCross[0].x) * scale);
    expect(hole.y - south[0].y).toBeCloseTo((coalsack.y - southernCross[0].y) * scale);
  });
});

describe('galaxyDensity（銀河の微塵の濃さ）', () => {
  const layout = computeLayout(1360, 850, false);
  const galaxy = computeGalaxy(layout, false);
  /** 川の中心から、流れに直角な向きへ離れた場所の濃さを平均する */
  const averageAt = (across: number) => {
    let total = 0;
    for (let along = -200; along <= 200; along += 10) {
      const x = galaxy.center.x + galaxy.direction.x * along - galaxy.direction.y * across;
      const y = galaxy.center.y + galaxy.direction.y * along + galaxy.direction.x * across;
      const density = galaxyDensity(x, y, galaxy);
      expect(density).toBeGreaterThanOrEqual(0);
      expect(density).toBeLessThanOrEqual(1);
      total += density;
    }
    return total / 41;
  };

  test('川の中が濃く、離れるとほとんどなくなる', () => {
    expect(averageAt(60)).toBeGreaterThan(averageAt(250));
    expect(averageAt(600)).toBeLessThan(0.01);
  });

  test('石炭袋の中には、微塵がほとんどない', () => {
    expect(galaxyDensity(galaxy.coalsack.x, galaxy.coalsack.y, galaxy)).toBeLessThan(0.02);
  });
});
