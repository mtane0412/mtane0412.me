/**
 * Vitest設定ファイル
 *
 * テストフレームワークの設定を定義します。
 * - TypeScript対応
 * - happy-domによるDOM環境のシミュレーション
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // DOM環境をシミュレート（Astroコンポーネントのテストに必要）
    environment: 'happy-dom',
    // テストファイルのパターン
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    // カバレッジ設定
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        '**/*.config.{js,ts}',
        '**/*.d.ts',
      ],
    },
  },
});
