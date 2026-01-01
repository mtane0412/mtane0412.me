/**
 * サンプルユーティリティ関数のテスト
 *
 * add関数の振る舞いを検証します。
 */
import { describe, test, expect } from 'vitest';
import { add } from './example';

describe('add関数', () => {
  test('1 + 2 = 3', () => {
    // 前提条件: 2つの正の整数
    const a = 1;
    const b = 2;

    // 実行: 加算を実行
    const result = add(a, b);

    // 検証: 正しい結果が返される
    expect(result).toBe(3);
  });

  test('負の数の加算', () => {
    // 前提条件: 負の整数を含む加算
    const a = -5;
    const b = 3;

    // 実行: 加算を実行
    const result = add(a, b);

    // 検証: 正しい結果が返される
    expect(result).toBe(-2);
  });
});
