/**
 * 顔と夜空をドットで描くクラス
 *
 * 等間隔に並べたドットの大きさを変えて、顔と星を表現します。
 * 顔のドットは「せはしくせはしく明滅しながら」（宮沢賢治『春と修羅』序）のとおり、
 * ところどころ消えてはまた灯ります。
 * 「視差効果を減らす」設定のときは動かさず、変化があったときだけ描き直します。
 */
import { type Bounds, EMPTY_DOT, type Layout, computeLayout, isInside, pushAway, toDotScale } from '../utils/dots';

/** 文字の近くなので描かないことを示す値 */
const HIDDEN_DOT = -2;
/** ドットの間隔（px）。顔が小さいときは、表情が分かるよう細かくする */
const SPACING = 9;
const SPACING_FINE = 6.5;
/** 細かい間隔に切り替える顔の大きさ（px） */
const FINE_FACE_SIZE = 460;
/** 文字のまわりで点を消す余白（px）。近い点は濁点に見えるため */
const WORD_MARGIN = 12;
/** 顔の最も大きいドットの半径（間隔に対する割合）。隣とわずかに重なる大きさ */
const MAX_RADIUS_RATIO = 0.56;
/** これより小さいドットは見えないため描かない（px） */
const MIN_VISIBLE_RADIUS = 0.1;
/** 1フレームで目標の大きさに近づく割合 */
const EASING = 0.09;
/** 最初に灯るまでの待ち時間の最大（ミリ秒） */
const MAX_START_DELAY = 2000;
/** 星として光らせる点の割合と、星の半径（px） */
const STAR_RATIO = 0.07;
const STAR_RADIUS = 0.35;
const STAR_GLOW = 1.5;
/** 顔のドットが消えるしきい値（正弦波の値）と、消えたときの大きさの割合 */
const BLINK_THRESHOLD = 0.93;
const BLINK_SCALE = 0.12;
/** 顔を横切る影のしきい値と、影の中の大きさの割合 */
const SHADOW_THRESHOLD = 0.82;
const SHADOW_SCALE = 0.35;
/** ポインターの影響範囲と、最大の移動量（px） */
const POINTER_RADIUS = 130;
const POINTER_STRENGTH = 26;
const FULL_CIRCLE = Math.PI * 2;

export class DotField {
  private readonly context: CanvasRenderingContext2D;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly portrait = matchMedia('(orientation: portrait)');
  private readonly color: string;
  private readonly startedAt = performance.now();
  private width = 0;
  private height = 0;
  private spacing = SPACING;
  private columns = 0;
  private rows = 0;
  /** 今の半径、目標とする大きさの割合、点ごとの乱数（0〜1） */
  private radii = new Float32Array();
  private targets = new Float32Array();
  private seeds = new Float32Array();
  /** 点を描かない文字の範囲 */
  private wordBounds: Bounds[] = [];
  private frame = 0;
  private pointer: { x: number; y: number } | null = null;

  /**
   * @param canvas - 描画先
   * @param face - 顔の画像（背景を透明にした白黒）
   * @param words - 点を重ねたくない文字の要素
   */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly face: HTMLImageElement,
    private readonly words: Element[],
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D が使えないため、ドットを描けません');
    this.context = context;
    this.color = getComputedStyle(canvas).color;
    this.reducedMotion.addEventListener('change', () => this.requestDraw());
  }

  /** 画面と文字の大きさに合わせて、ドットを並べ直す */
  resize(): void {
    const ratio = Math.min(devicePixelRatio, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = this.width * ratio;
    this.canvas.height = this.height * ratio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const layout = computeLayout(this.width, this.height, this.portrait.matches);
    this.spacing = layout.size < FINE_FACE_SIZE ? SPACING_FINE : SPACING;
    this.columns = Math.ceil(this.width / this.spacing) + 1;
    this.rows = Math.ceil(this.height / this.spacing) + 1;
    const count = this.columns * this.rows;
    if (this.seeds.length !== count) {
      this.seeds = Float32Array.from({ length: count }, () => Math.random());
      this.radii = new Float32Array(count);
    }
    this.wordBounds = this.words.map((element) => element.getBoundingClientRect());
    this.targets = this.createTargets(layout);
    this.requestDraw();
  }

  /** ポインターの位置を伝える。画面の外に出たら null を渡す */
  setPointer(pointer: { x: number; y: number } | null): void {
    this.pointer = pointer;
  }

  /** 顔をドットの数まで縮小し、画素ごとの明るさを大きさの割合に変える */
  private createTargets(layout: Layout): Float32Array<ArrayBuffer> {
    const targets = new Float32Array(this.columns * this.rows).fill(EMPTY_DOT);
    for (let index = 0; index < targets.length; index++) {
      const x = (index % this.columns) * this.spacing;
      const y = Math.floor(index / this.columns) * this.spacing;
      if (this.isNearWords(x, y)) targets[index] = HIDDEN_DOT;
    }

    const cells = Math.round(layout.size / this.spacing);
    // 顔を置く高さがない画面では、夜空だけを描く（大きさ0の画像は読み取れないため）
    if (cells === 0) return targets;
    const offsetX = Math.round(layout.x / this.spacing);
    const offsetY = Math.round(layout.y / this.spacing);
    const buffer = document.createElement('canvas');
    buffer.width = cells;
    buffer.height = cells;
    const context = buffer.getContext('2d');
    if (!context) throw new Error('Canvas 2D が使えないため、顔を読み取れません');
    context.imageSmoothingQuality = 'high';
    context.drawImage(this.face, 0, 0, cells, cells);
    const { data } = context.getImageData(0, 0, cells, cells);
    for (let row = 0; row < cells; row++) {
      for (let column = 0; column < cells; column++) {
        const pixel = (row * cells + column) * 4;
        // 白黒の画像なので、赤の値をそのまま明るさとして使う
        const scale = toDotScale(data[pixel] / 255, data[pixel + 3] / 255);
        if (scale !== EMPTY_DOT) targets[(row + offsetY) * this.columns + column + offsetX] = scale;
      }
    }
    return targets;
  }

  private isNearWords(x: number, y: number): boolean {
    return this.wordBounds.some((area) => isInside(x, y, area, WORD_MARGIN));
  }

  private requestDraw(): void {
    if (this.frame === 0) this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  /** 夜空の点の半径を求める。一部の点だけを、瞬く星として見せる */
  private starRadius(seed: number, blink: number): number {
    return seed < STAR_RATIO ? STAR_RADIUS + Math.max(0, blink) * STAR_GLOW : 0;
  }

  /** 顔の点の半径を求める */
  private faceRadius(scale: number, column: number, row: number, seconds: number, blink: number): number {
    const shadow = Math.sin(column * 0.09 - row * 0.05 + seconds * 0.55) * Math.sin(row * 0.07 + seconds * 0.31);
    return (
      scale *
      this.spacing *
      MAX_RADIUS_RATIO *
      (blink > BLINK_THRESHOLD ? BLINK_SCALE : 1) *
      (shadow > SHADOW_THRESHOLD ? SHADOW_SCALE : 1)
    );
  }

  private draw(time: number): void {
    this.frame = 0;
    const still = this.reducedMotion.matches;
    const seconds = time / 1000;
    const { context, spacing, pointer } = this;
    context.clearRect(0, 0, this.width, this.height);
    context.fillStyle = this.color;
    context.beginPath();
    for (let row = 0; row < this.rows; row++) {
      for (let column = 0; column < this.columns; column++) {
        const index = row * this.columns + column;
        const scale = this.targets[index];
        if (scale === HIDDEN_DOT) continue;
        const seed = this.seeds[index];
        if (still) {
          // 止めて見せるときは、星の明るさだけを点ごとに変える
          this.radii[index] =
            scale === EMPTY_DOT
              ? this.starRadius(seed, seed / STAR_RATIO)
              : scale * spacing * MAX_RADIUS_RATIO;
        } else if (time - this.startedAt > seed * MAX_START_DELAY) {
          // 点ごとに周期と位相をずらす
          const blink = Math.sin(seconds * (0.5 + seed) + seed * 1000);
          const target =
            scale === EMPTY_DOT ? this.starRadius(seed, blink) : this.faceRadius(scale, column, row, seconds, blink);
          this.radii[index] += (target - this.radii[index]) * EASING;
        }
        const radius = this.radii[index];
        if (radius < MIN_VISIBLE_RADIUS) continue;

        let x = column * spacing;
        let y = row * spacing;
        if (pointer && !still) {
          const shift = pushAway(x - pointer.x, y - pointer.y, POINTER_RADIUS, POINTER_STRENGTH);
          x += shift.x;
          y += shift.y;
          // 逃げた先が文字の近くなら描かない
          if ((shift.x !== 0 || shift.y !== 0) && this.isNearWords(x, y)) continue;
        }
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, FULL_CIRCLE);
      }
    }
    context.fill();
    if (!still) this.requestDraw();
  }
}
