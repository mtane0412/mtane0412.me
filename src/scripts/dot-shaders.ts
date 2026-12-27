/**
 * 粒を動かして描くシェーダー（GPU で動くプログラム）
 *
 * 顔も銀河も、同じ微塵の集まりとして描きます。微塵は流れに沿って這い、消えてはまた元の場所の近くから湧きます。
 * 顔は、微塵が集まってぼんやり現れ、川の流れにほどけ、また集まります。
 */

/** シェーダーに渡せる、文字の範囲の最大数 */
export const MAX_WORD_AREAS = 4;

/** 粒の種類。シェーダーの a_kind に渡す */
export const KIND = { star: 0, face: 1, galaxy: 2 } as const;

/** 粒の位置・大きさ・明るさを求める */
export const VERTEX_SHADER = `#version 300 es
precision highp float;

in vec2 a_home;       // 湧く場所（px）
in float a_radius;    // 半径（px）
in float a_brightness;
in float a_seed;      // 粒ごとの乱数（0〜1）
in float a_kind;      // 0: 星、1: 顔、2: 銀河

uniform vec2 u_resolution;  // 画面の大きさ（px）
uniform float u_ratio;      // 1px あたりの実際の画素数
uniform float u_face_size;  // 顔の一辺（px）
uniform vec2 u_direction;   // 銀河が流れる向き（長さ1）
uniform vec3 u_coalsack;    // 石炭袋の中心と半径（px）。半径 0 なら無し
uniform vec4 u_words[${MAX_WORD_AREAS}];  // 文字の範囲（左・上・右・下、px）
uniform int u_word_count;
uniform float u_word_margin; // 文字のまわりに空ける余白（px）
uniform float u_seconds;    // ページを開いてからの時間（秒）
uniform bool u_still;       // 動かさずに見せるなら true

out float v_alpha;
out float v_point_size;

// 渦を巻く流れの向きと速さ。流れ関数を微分した形なので、粒が一か所に溜まらない
vec2 flow(vec2 p, float t) {
  vec2 v = vec2(0.0);
  v += vec2(0.8, -0.6) * cos(dot(p, vec2(6.0, 8.0)) + t * 0.31);
  v += vec2(-0.7, -0.7) * cos(dot(p, vec2(13.0, -13.0)) - t * 0.43 + 1.7 * sin(p.y * 7.0 + t * 0.2));
  v += vec2(0.95, 0.3) * cos(dot(p, vec2(-9.0, 28.5)) + t * 0.57 + 1.3 * sin(p.x * 11.0 - t * 0.26));
  v += vec2(0.25, -0.97) * cos(dot(p, vec2(38.8, 10.0)) - t * 0.71);
  return v * 0.6;
}

// 顔の集まり具合（0: ほどけている、1: 集まっている）。約40秒で一巡し、場所によって少しずれる
float gatherAt(vec2 p, float t) {
  float wave = sin(t * 0.16 - 0.7 + 0.8 * sin(p.x * 3.3 + p.y * 2.1 + t * 0.07));
  return smoothstep(-1.1, 0.9, wave);
}

// 粒ごとに決まる、中心ほど多いばらつき
vec2 scatterOf(float seed) {
  float angle = fract(seed * 113.3) * 6.2832;
  float amount = fract(seed * 1931.7);
  return vec2(cos(angle), sin(angle)) * amount * amount;
}

// 湧いてから消えるまでの明るさ
float fadeOf(float life) {
  return smoothstep(0.0, 0.3, life) * (1.0 - smoothstep(0.7, 1.0, life));
}

// 文字の余白に入った粒を消す（0: 消す、1: そのまま）
float clearOfWords(vec2 position) {
  float clear = 1.0;
  for (int i = 0; i < u_word_count; i++) {
    vec2 outside = max(max(u_words[i].xy - position, position - u_words[i].zw), 0.0);
    clear *= smoothstep(u_word_margin, u_word_margin * 2.0, length(outside));
  }
  return clear;
}

void main() {
  vec2 position = a_home;
  float alpha = a_brightness;
  float t = u_still ? 0.0 : u_seconds;
  vec2 p = a_home / max(u_face_size, 1.0);

  if (a_kind == 1.0) {
    float gather = u_still ? 0.8 : gatherAt(p, t);
    float loose = 1.0 - gather;
    float life = u_still ? 0.5 : fract(t / (5.0 + 6.0 * a_seed) + a_seed * 91.7);
    vec2 offset = scatterOf(a_seed) * mix(0.014, 0.16, loose);
    offset += flow(p, t) * mix(0.012, 0.05, loose) * (life - 0.5);
    offset += u_direction * 0.16 * loose * (life - 0.3);
    position += offset * u_face_size;
    alpha *= mix(0.3, 1.0, gather) * fadeOf(life);
  } else if (a_kind == 2.0) {
    float life = u_still ? 0.5 : fract(t / (14.0 + 12.0 * a_seed) + a_seed * 91.7);
    position += (u_direction * 0.1 + flow(p, t) * 0.025) * (life - 0.5) * u_face_size;
    alpha *= fadeOf(life);
  } else if (!u_still) {
    alpha *= 0.85 + 0.15 * sin(t * (0.3 + a_seed * 0.6) + a_seed * 1000.0);
  }
  // 粒は動くので、石炭袋と文字の余白は、動いたあとの位置で判定する
  if (u_coalsack.z > 0.0) {
    float depth = distance(position, u_coalsack.xy) / u_coalsack.z;
    alpha *= 1.0 - exp(-pow(depth, 4.0));
  }
  if (a_kind != 0.0) alpha *= clearOfWords(position);
  // 開いた直後は、粒ごとに遅れて現れる
  if (!u_still) alpha *= smoothstep(0.0, 1.8, t - a_seed * 2.2);

  gl_Position = vec4(position / u_resolution * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  // 縁をなめらかにするため、1画素ぶん大きく描く
  v_point_size = a_radius * 2.0 * u_ratio + 1.0;
  gl_PointSize = v_point_size;
  v_alpha = alpha;
}
`;

/** 粒を、縁のなめらかな白い円として塗る */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in float v_alpha;
in float v_point_size;
out vec4 color;

void main() {
  float distance_to_edge = (0.5 - length(gl_PointCoord - 0.5)) * v_point_size;
  color = vec4(v_alpha * clamp(distance_to_edge, 0.0, 1.0));
}
`;
