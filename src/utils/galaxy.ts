/**
 * 銀河の配置の計算
 *
 * 顔の中心を通って斜めに流れる微塵の川と、上流の北十字、下流の南十字と石炭袋の位置を決めます。
 */
import { type ConstellationStar, coalsack, northernCross, southernCross } from '../data/constellations';
import type { Layout } from './dots';

interface Point {
  x: number;
  y: number;
}

export interface PlacedStar extends Point {
  magnitude: number;
}

export interface Galaxy {
  center: Point;
  /** 川が流れる向き（長さ1）。北十字から南十字へ向かう */
  direction: Point;
  /** 顔の一辺（px）。川の幅などの基準にする */
  size: number;
  north: PlacedStar[];
  south: PlacedStar[];
  coalsack: Point & { radius: number };
}

/** 川の傾き（水平からの角度、ラジアン）。どちらも、言葉の上を避けて流れる角度 */
const LANDSCAPE_TILT = (62 * Math.PI) / 180;
const PORTRAIT_TILT = (50 * Math.PI) / 180;
/** 顔の中心から十字までの距離（顔の一辺に対する割合） */
const CROSS_DISTANCE = 0.48;
/** 空の角度1度あたりの長さ（顔の一辺に対する割合）。南十字は小さいので大きめに見せる */
const NORTH_SCALE = 0.0085;
const SOUTH_SCALE = 0.016;
/** 川の幅と、中央を走る暗い筋の幅（顔の一辺に対する割合） */
const RIVER_WIDTH = 0.3;
const RIFT_WIDTH = 0.05;
const RIFT_DEPTH = 0.75;

/** 星座の重心を求める */
function centroidOf(stars: ConstellationStar[]): Point {
  return {
    x: stars.reduce((total, { x }) => total + x, 0) / stars.length,
    y: stars.reduce((total, { y }) => total + y, 0) / stars.length,
  };
}

/** 星座の重心を at に合わせ、回転・拡大して置く */
function placeStars(stars: ConstellationStar[], at: Point, scale: number, rotation: number): PlacedStar[] {
  const { x: centerX, y: centerY } = centroidOf(stars);
  const cos = Math.cos(rotation) * scale;
  const sin = Math.sin(rotation) * scale;
  return stars.map(({ x, y, magnitude }) => ({
    x: at.x + (x - centerX) * cos - (y - centerY) * sin,
    y: at.y + (x - centerX) * sin + (y - centerY) * cos,
    magnitude,
  }));
}

/**
 * 顔の位置に合わせて、銀河を置く
 * @param layout - 顔を置く正方形
 * @param isPortrait - 縦長の画面なら true
 */
export function computeGalaxy({ x, y, size }: Layout, isPortrait: boolean): Galaxy {
  const tilt = isPortrait ? PORTRAIT_TILT : LANDSCAPE_TILT;
  const center = { x: x + size / 2, y: y + size / 2 };
  const direction = { x: -Math.cos(tilt), y: Math.sin(tilt) };
  const distance = size * CROSS_DISTANCE;
  const northAt = { x: center.x - direction.x * distance, y: center.y - direction.y * distance };
  const southAt = { x: center.x + direction.x * distance, y: center.y + direction.y * distance };

  const deneb = northernCross[0];
  const albireo = northernCross[northernCross.length - 1];
  const axis = Math.atan2(albireo.y - deneb.y, albireo.x - deneb.x);
  const rotation = Math.atan2(direction.y, direction.x) - axis;
  const southScale = size * SOUTH_SCALE;
  const southCentroid = centroidOf(southernCross);
  return {
    center,
    direction,
    size,
    north: placeStars(northernCross, northAt, size * NORTH_SCALE, rotation),
    south: placeStars(southernCross, southAt, southScale, 0),
    coalsack: {
      x: southAt.x + (coalsack.x - southCentroid.x) * southScale,
      y: southAt.y + (coalsack.y - southCentroid.y) * southScale,
      radius: coalsack.radius * southScale,
    },
  };
}

/**
 * 銀河の微塵の濃さ（0〜1）を求める
 *
 * 川の中央ほど濃く、暗い筋と濃淡のむらがあり、石炭袋の中には何もありません。
 */
export function galaxyDensity(x: number, y: number, galaxy: Galaxy): number {
  const { center, direction, size } = galaxy;
  const along = ((x - center.x) * direction.x + (y - center.y) * direction.y) / size;
  const across = ((y - center.y) * direction.x - (x - center.x) * direction.y) / size;
  const meander = 0.05 * Math.sin(along * 4.1 + 0.6) + 0.025 * Math.sin(along * 9.7);
  const river = Math.exp(-(((across - meander * 0.5) / RIVER_WIDTH) ** 2) * 2);
  const riftWidth = RIFT_WIDTH * (1 + 0.5 * Math.sin(along * 6.3 + 1));
  const rift = 1 - RIFT_DEPTH * Math.exp(-(((across - 0.06 - meander) / riftWidth) ** 2));
  const cloud =
    0.65 +
    0.2 * Math.sin(along * 8.3 + across * 5.1 + 2 * Math.sin(across * 7.7)) +
    0.15 * Math.sin(along * 17.9 - across * 14.3 + 1.5 * Math.sin(along * 11.1));
  const { coalsack: hole } = galaxy;
  const holeEdge = Math.hypot(x - hole.x, y - hole.y) / hole.radius;
  return river * rift * cloud * (1 - Math.exp(-(holeEdge ** 4)));
}
