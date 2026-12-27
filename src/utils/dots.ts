/**
 * ドット表現の計算ユーティリティ
 *
 * 描画や DOM に依存しない計算だけを置きます。描画は scripts/dot-field.ts が担当します。
 */

export interface Layout {
  x: number;
  y: number;
  size: number;
}

export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 横長の画面で、名前とリンクのために上下に空ける高さ（px） */
const FOOTER_SPACE = 60;
/** この不透明度に満たない画素は、顔の外側とみなす */
const MIN_ALPHA = 0.35;
/** 明るさのうち、黒つぶれとして切り捨てる下端と、残りの幅 */
const BLACK_POINT = 0.12;
const LUMINANCE_RANGE = 0.8;

/** まいた範囲の中での粒の位置（0〜1） */
export interface Grain {
  u: number;
  v: number;
}

/**
 * 画素の明るさから、粒の密度（0〜1）を求める
 * @param luminance - 明るさ（0〜1）
 * @param alpha - 不透明度（0〜1）
 * @returns 密度。顔の外側と、黒くつぶれたところは 0
 */
export function toDensity(luminance: number, alpha: number): number {
  if (alpha < MIN_ALPHA) return 0;
  return Math.min(1, Math.max(0, (luminance - BLACK_POINT) / LUMINANCE_RANGE));
}

/**
 * 濃淡に合わせて粒をまく
 *
 * マス目ごとに最大1粒を、マスの中でずらして置きます。完全な乱数で置くと、粒が固まってざらつくためです。
 * @param columns - 横のマスの数
 * @param rows - 縦のマスの数
 * @param densityAt - 位置（0〜1）から密度（0〜1）を返す関数
 * @param random - 0以上1未満の乱数を返す関数
 */
export function scatterGrains(
  columns: number,
  rows: number,
  densityAt: (u: number, v: number) => number,
  random: () => number,
): Grain[] {
  const grains: Grain[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (random() >= densityAt((column + 0.5) / columns, (row + 0.5) / rows)) continue;
      grains.push({ u: (column + random()) / columns, v: (row + random()) / rows });
    }
  }
  return grains;
}

/**
 * 画面の大きさから、顔を置く正方形の位置を求める
 * @param width - 画面の幅（px）
 * @param height - 画面の高さ（px）
 * @param isPortrait - 縦長の画面なら true（顔を上、言葉を下に置く）
 */
export function computeLayout(width: number, height: number, isPortrait: boolean): Layout {
  if (isPortrait) {
    const size = Math.min(width * 0.86, height * 0.44);
    return { x: (width - size) / 2, y: height * 0.05, size };
  }
  const size = Math.max(0, Math.min(width * 0.52, height * 0.8, height - FOOTER_SPACE * 2));
  return { x: width * 0.07, y: (height - size) / 2 - height * 0.01, size };
}

/** 点から範囲までの距離（px）を求める。範囲の中なら 0 */
export function distanceTo(x: number, y: number, { left, top, right, bottom }: Bounds): number {
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
}

/** 画像の端を闇に溶かす幅（顔の一辺に対する割合） */
const SIDE_FADE = 0.22;
const BOTTOM_FADE = 0.35;

/** 0〜1の範囲で、始まりと終わりがなめらかな変化に変える */
export function smoothstep(value: number): number {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * 画像の四角い切れ目が見えないよう、端に近い粒を減らす割合（0〜1）を求める
 * @param u - 顔の中の横位置（0〜1）
 * @param v - 顔の中の縦位置（0〜1）
 */
export function edgeFade(u: number, v: number): number {
  return (
    smoothstep(u / SIDE_FADE) *
    smoothstep((1 - u) / SIDE_FADE) *
    smoothstep(v / SIDE_FADE) *
    smoothstep((1 - v) / BOTTOM_FADE)
  );
}

/**
 * 星の半径（px）と明るさ（0〜1）を求める。本物の夜空のように、暗い星を多くする
 * @param seed - 星ごとの乱数（0〜1）
 */
export function starAppearance(seed: number): { radius: number; brightness: number } {
  return { radius: 0.4 + 0.6 * seed ** 8, brightness: 0.14 + 0.8 * seed ** 5 };
}
