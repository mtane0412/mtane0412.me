/**
 * トップページのドットを動かすスクリプト
 *
 * スクリプトが動かない環境でも、言葉とリンクは HTML だけで読めます。
 */
import faceImage from '../images/dots-garlic.png';
import { DotField } from './dot-field';

const canvas = document.querySelector<HTMLCanvasElement>('#dots');
if (!canvas) throw new Error('ドットを描く canvas が見つかりません');
const words = [...document.querySelectorAll('[data-clear-dots]')];

const face = new Image();
face.src = faceImage.src;
// 書体が読み込まれてから文字の大きさを測る
await Promise.all([face.decode(), document.fonts.ready]);

const field = new DotField(canvas, face, words);
const observer = new ResizeObserver(() => field.resize());
for (const element of [canvas, ...words]) observer.observe(element);

addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
  if (pointerType === 'mouse') field.setPointer({ x: clientX, y: clientY });
});
document.documentElement.addEventListener('pointerleave', () => field.setPointer(null));
