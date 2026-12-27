/**
 * ドット表現の計算ユーティリティ
 *
 * 描画や DOM に依存しない計算だけを置きます。描画は scripts/dot-field.ts が担当します。
 */

/** 顔の外側（夜空）であることを示す値 */
export const EMPTY_DOT = -1;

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

/**
 * 画素の明るさから、ドットの大きさの割合（0〜1）を求める
 *
 * 面積が明るさに比例して見えるよう、平方根を半径の割合にします。
 * @param luminance - 明るさ（0〜1）
 * @param alpha - 不透明度（0〜1）
 * @returns 大きさの割合。顔の外側なら EMPTY_DOT
 */
export function toDotScale(luminance: number, alpha: number): number {
  if (alpha < MIN_ALPHA) return EMPTY_DOT;
  return Math.sqrt(Math.min(1, Math.max(0, (luminance - BLACK_POINT) / LUMINANCE_RANGE)));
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

/**
 * 点が、範囲とその周囲の余白に入っているかを調べる
 * @param margin - 範囲の外側に足す余白（px）
 */
export function isInside(x: number, y: number, bounds: Bounds, margin: number): boolean {
  return (
    x > bounds.left - margin && x < bounds.right + margin && y > bounds.top - margin && y < bounds.bottom + margin
  );
}

/**
 * ポインターから離れる向きの移動量を求める
 * @param dx - ポインターから見たドットの横位置（px）
 * @param dy - ポインターから見たドットの縦位置（px）
 * @param radius - 影響する範囲の半径（px）
 * @param strength - 最大の移動量（px）
 */
export function pushAway(dx: number, dy: number, radius: number, strength: number): { x: number; y: number } {
  const distance = Math.hypot(dx, dy);
  if (distance === 0 || distance >= radius) return { x: 0, y: 0 };
  const amount = ((1 - distance / radius) ** 2 * strength) / distance;
  return { x: dx * amount, y: dy * amount };
}
