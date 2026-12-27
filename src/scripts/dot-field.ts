/**
 * 銀河と、その中にぼんやり現れる顔を、細かい粒で描くクラス
 *
 * 「まづもろともにかがやく宇宙の微塵となりて無方の空にちらばらう」（宮沢賢治『農民芸術概論綱要』）に基づき、
 * 顔を、銀河の微塵が一時だけ集まったものとして見せます。
 * 粒をまく場所だけをここで決め、動きと描画は GPU（dot-shaders.ts）に任せます。
 * 「視差効果を減らす」設定のときは動かさず、変化があったときだけ描き直します。
 */
import {
  type Bounds,
  type Layout,
  computeLayout,
  distanceTo,
  edgeFade,
  scatterGrains,
  smoothstep,
  starAppearance,
  toDensity,
} from '../utils/dots';
import { type Galaxy, computeGalaxy, galaxyDensity } from '../utils/galaxy';
import { FRAGMENT_SHADER, KIND, MAX_WORD_AREAS, VERTEX_SHADER } from './dot-shaders';

/** 文字のまわりで粒と星を消す余白（px）。近い点は濁点に見えるため */
const WORD_MARGIN = 12;
/** 文字に近づくにつれて銀河を薄くする範囲（px） */
const GALAXY_CLEAR_START = 30;
const GALAXY_CLEAR_RANGE = 90;
/** これより薄いところには、銀河の粒を置かない */
const MIN_GALAXY_DENSITY = 0.002;
/** 顔の一辺に並べる粒の数の目安と、粒の間隔の下限・上限（px） */
const GRAINS_PER_SIDE = 560;
const MIN_SPACING = 0.75;
const MAX_SPACING = 1.8;
/** 粒の半径（間隔に対する割合）と、そのばらつき */
const RADIUS_RATIO = 0.34;
const RADIUS_RANGE = 0.2;
/** 粒の半径の下限（実際の画素数）。これより小さいと暗く沈む */
const MIN_RADIUS_PIXELS = 0.5;
/** 顔の粒の明るさ。暗いところから明るいところまでの幅。淡く見せるため、1 まで上げない */
const FACE_MIN_BRIGHTNESS = 0.08;
const FACE_MAX_BRIGHTNESS = 0.36;
/** 銀河の粒の間隔・半径（px）と、明るさの範囲 */
const GALAXY_SPACING = 1.6;
const GALAXY_RADIUS = 0.45;
const GALAXY_MIN_BRIGHTNESS = 0.2;
const GALAXY_MAX_BRIGHTNESS = 1;
/** 十字の星の半径（px）。0等星の大きさと、1等級暗くなるごとに小さくする量 */
const CROSS_RADIUS = 2;
const CROSS_RADIUS_STEP = 0.3;
/** 星1つあたりの空の広さ（平方px） */
const AREA_PER_STAR = 3200;
const MAX_PIXEL_RATIO = 2;
const MAX_CHANNEL = 255;

/** 頂点データの並び。名前はシェーダーの変数、size は数値の個数 */
const ATTRIBUTES = [
  { name: 'a_home', size: 2 },
  { name: 'a_radius', size: 1 },
  { name: 'a_brightness', size: 1 },
  { name: 'a_seed', size: 1 },
  { name: 'a_kind', size: 1 },
];
const VALUES_PER_GRAIN = ATTRIBUTES.reduce((total, { size }) => total + size, 0);

export class DotField {
  private readonly gl: WebGL2RenderingContext;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly portrait = matchMedia('(orientation: portrait)');
  private readonly startedAt = performance.now();
  private program: WebGLProgram;
  private count = 0;
  private frame = 0;

  /**
   * @param canvas - 描画先
   * @param image - 顔の画像（背景を透明にした白黒）
   * @param words - 星を重ねたくない文字の要素
   */
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly image: HTMLImageElement,
    private readonly words: Element[],
  ) {
    if (words.length > MAX_WORD_AREAS) throw new Error(`文字の範囲は ${MAX_WORD_AREAS} 個までです`);
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) throw new Error('WebGL2 が使えないため、粒を描けません');
    this.gl = gl;
    this.program = this.createProgram();
    this.reducedMotion.addEventListener('change', () => this.requestDraw());
    // スマホなどで GPU の記憶が失われたら、復帰したときに作り直す
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.program = this.createProgram();
      this.resize();
    });
  }

  /** 画面と文字の大きさに合わせて、粒をまき直す */
  resize(): void {
    const { gl, canvas, program } = this;
    if (gl.isContextLost()) return;
    const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    const { clientWidth: width, clientHeight: height } = canvas;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const layout = computeLayout(width, height, this.portrait.matches);
    const galaxy = computeGalaxy(layout, this.portrait.matches);
    const wordAreas = this.words.map((element) => element.getBoundingClientRect());
    const grains = [
      ...this.createGalaxy(width, height, galaxy, wordAreas),
      ...this.createFace(layout, ratio),
      ...this.createStars(width, height, galaxy, wordAreas),
    ];
    const data = new Float32Array(grains.flat());
    this.count = data.length / VALUES_PER_GRAIN;
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
    gl.uniform1f(gl.getUniformLocation(program, 'u_ratio'), ratio);
    gl.uniform1f(gl.getUniformLocation(program, 'u_face_size'), layout.size);
    gl.uniform2f(gl.getUniformLocation(program, 'u_direction'), galaxy.direction.x, galaxy.direction.y);
    const { x: holeX, y: holeY, radius: holeRadius } = galaxy.coalsack;
    gl.uniform3f(gl.getUniformLocation(program, 'u_coalsack'), holeX, holeY, holeRadius);
    const edges = wordAreas.flatMap(({ left, top, right, bottom }) => [left, top, right, bottom]);
    gl.uniform4fv(gl.getUniformLocation(program, 'u_words'), edges);
    gl.uniform1i(gl.getUniformLocation(program, 'u_word_count'), wordAreas.length);
    gl.uniform1f(gl.getUniformLocation(program, 'u_word_margin'), WORD_MARGIN);
    this.requestDraw();
  }

  /** シェーダーを組み立て、頂点データの読み方を設定する */
  private createProgram(): WebGLProgram {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('シェーダーを作れません');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`シェーダーに誤りがあります: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`シェーダーをつなげません: ${gl.getProgramInfoLog(program)}`);
    }
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const bytes = Float32Array.BYTES_PER_ELEMENT;
    let offset = 0;
    for (const { name, size } of ATTRIBUTES) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, VALUES_PER_GRAIN * bytes, offset * bytes);
      offset += size;
    }
    return program;
  }

  /** 顔の濃淡に合わせて粒をまく。値の並びは ATTRIBUTES のとおり */
  private createFace(layout: Layout, ratio: number): number[][] {
    const spacing = Math.min(MAX_SPACING, Math.max(MIN_SPACING, layout.size / GRAINS_PER_SIDE));
    const minRadius = Math.max(spacing * RADIUS_RATIO, MIN_RADIUS_PIXELS / ratio);
    const cells = Math.round(layout.size / spacing);
    // 顔を置く高さがない画面では、夜空だけを描く（大きさ0の画像は読み取れないため）
    if (cells === 0) return [];
    const buffer = document.createElement('canvas');
    buffer.width = cells;
    buffer.height = cells;
    const context = buffer.getContext('2d');
    if (!context) throw new Error('Canvas 2D が使えないため、顔を読み取れません');
    context.imageSmoothingQuality = 'high';
    context.drawImage(this.image, 0, 0, cells, cells);
    const { data } = context.getImageData(0, 0, cells, cells);
    const densityAt = (u: number, v: number): number => {
      const pixel = (Math.floor(v * cells) * cells + Math.floor(u * cells)) * 4;
      // 白黒の画像なので、赤の値をそのまま明るさとして使う
      return toDensity(data[pixel] / MAX_CHANNEL, data[pixel + 3] / MAX_CHANNEL) * edgeFade(u, v);
    };
    return scatterGrains(cells, cells, densityAt, Math.random).map(({ u, v }) => [
      layout.x + u * layout.size,
      layout.y + v * layout.size,
      minRadius + Math.random() * spacing * RADIUS_RANGE,
      FACE_MIN_BRIGHTNESS + (FACE_MAX_BRIGHTNESS - FACE_MIN_BRIGHTNESS) * densityAt(u, v),
      Math.random(),
      KIND.face,
    ]);
  }

  /** 銀河の微塵をまく。文字の近くは空ける。値の並びは ATTRIBUTES のとおり */
  private createGalaxy(width: number, height: number, galaxy: Galaxy, wordAreas: Bounds[]): number[][] {
    // 顔の大きさを川の幅の基準にするため、顔を置けない画面では川も描かない
    if (galaxy.size === 0) return [];
    const densityAt = (u: number, v: number): number => {
      const x = u * width;
      const y = v * height;
      const density = galaxyDensity(x, y, galaxy);
      // 画面の多くは川の外なので、文字までの距離を調べる前に打ち切る
      if (density < MIN_GALAXY_DENSITY) return 0;
      const clearance = Math.min(...wordAreas.map((area) => distanceTo(x, y, area)));
      return density * smoothstep((clearance - GALAXY_CLEAR_START) / GALAXY_CLEAR_RANGE);
    };
    const columns = Math.ceil(width / GALAXY_SPACING);
    const rows = Math.ceil(height / GALAXY_SPACING);
    return scatterGrains(columns, rows, densityAt, Math.random).map(({ u, v }) => [
      u * width,
      v * height,
      GALAXY_RADIUS,
      // 明るい粒ほど少なくする
      GALAXY_MIN_BRIGHTNESS + (GALAXY_MAX_BRIGHTNESS - GALAXY_MIN_BRIGHTNESS) * Math.random() ** 3,
      Math.random(),
      KIND.galaxy,
    ]);
  }

  /** 北十字・南十字と、文字と石炭袋を避けて散らした星を作る。値の並びは ATTRIBUTES のとおり */
  private createStars(width: number, height: number, galaxy: Galaxy, wordAreas: Bounds[]): number[][] {
    const crosses = galaxy.size === 0 ? [] : [...galaxy.north, ...galaxy.south];
    const scattered = Array.from({ length: Math.round((width * height) / AREA_PER_STAR) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
    })).filter(
      ({ x, y }) =>
        Math.hypot(x - galaxy.coalsack.x, y - galaxy.coalsack.y) > galaxy.coalsack.radius &&
        wordAreas.every((area) => distanceTo(x, y, area) > WORD_MARGIN),
    );
    return [
      ...crosses.map(({ x, y, magnitude }) => [
        x,
        y,
        CROSS_RADIUS - magnitude * CROSS_RADIUS_STEP,
        1,
        Math.random(),
        KIND.star,
      ]),
      ...scattered.map(({ x, y }) => {
        const { radius, brightness } = starAppearance(Math.random());
        return [x, y, radius, brightness, Math.random(), KIND.star];
      }),
    ];
  }

  private requestDraw(): void {
    if (this.frame === 0) this.frame = requestAnimationFrame((time) => this.draw(time));
  }

  private draw(time: number): void {
    this.frame = 0;
    const { gl, program } = this;
    const still = this.reducedMotion.matches;
    gl.uniform1f(gl.getUniformLocation(program, 'u_seconds'), (time - this.startedAt) / 1000);
    gl.uniform1i(gl.getUniformLocation(program, 'u_still'), still ? 1 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
    if (!still) this.requestDraw();
  }
}
