/**
 * ESLint設定ファイル
 *
 * Astroプロジェクト用のLint設定を定義します。
 * - TypeScript対応
 * - Astroファイル対応
 */
import eslintPluginAstro from 'eslint-plugin-astro';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

export default [
  // TypeScriptファイルの設定
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
    },
    rules: {
      // TypeScript推奨ルール
      '@typescript-eslint/no-unused-vars': ['warn', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      }],
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  // Astroファイルの設定
  ...eslintPluginAstro.configs.recommended,
  // グローバル除外設定
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.astro/**',
      '**/*.config.js',
      '**/*.config.mjs',
    ],
  },
];
