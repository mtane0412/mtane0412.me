/**
 * 『銀河鉄道の夜』の旅の始まりと終わりにある、二つの十字の星
 *
 * x・y は実際の赤経・赤緯から求めた、空の上での角度（度）です。北を上、東を左とします。
 */
export interface ConstellationStar {
  x: number;
  y: number;
  /** 等級。小さいほど明るい */
  magnitude: number;
}

/** 北十字（はくちょう座）。最初がデネブ、最後がくちばしのアルビレオ */
export const northernCross: ConstellationStar[] = [
  { x: -3.66, y: -5.02, magnitude: 1.25 },
  { x: 0, y: 0, magnitude: 2.23 },
  { x: -4.58, y: 6.29, magnitude: 2.48 },
  { x: 7.1, y: -4.87, magnitude: 2.87 },
  { x: 9.82, y: 12.3, magnitude: 3.05 },
];

/** 南十字（みなみじゅうじ座） */
export const southernCross: ConstellationStar[] = [
  { x: 0.43, y: 3.1, magnitude: 0.77 },
  { x: -2.21, y: -0.31, magnitude: 1.25 },
  { x: -0.14, y: -2.89, magnitude: 1.63 },
  { x: 1.86, y: -1.25, magnitude: 2.79 },
];

/** 石炭袋（南十字のそばの暗黒星雲）の中心と半径 */
export const coalsack = { x: -2.9, y: 3.2, radius: 2.6 };
