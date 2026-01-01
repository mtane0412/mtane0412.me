# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

本リポジトリは、個人ウェブサイト（https://mtane0412.me）をAstroで構築したシンプルなポートフォリオサイトです。

## 開発コマンド

すべてのコマンドはプロジェクトルートで実行します：

| コマンド | 説明 |
|---------|------|
| `npm install` | 依存関係をインストール |
| `npm run dev` | 開発サーバーを起動（localhost:4321） |
| `npm run build` | 本番用ビルドを実行（型チェック + ビルド） |
| `npm run preview` | ビルド結果をローカルでプレビュー |
| `npm run astro check` | TypeScript型チェックとAstroファイルの検証 |

## アーキテクチャ

### プロジェクト構造

```
/
├── public/          # 静的アセット（favicon、opengraph画像など）
├── src/
│   ├── components/  # 再利用可能なAstroコンポーネント
│   ├── images/      # ソース画像（Astro最適化対象）
│   ├── layouts/     # レイアウトコンポーネント
│   └── pages/       # ページルート（index.astroがトップページ）
└── astro.config.mjs # Astro設定ファイル
```

### 主要な統合機能

本プロジェクトは以下のAstro統合を使用しています：

- **Tailwind CSS**: スタイリングフレームワーク
- **astro-icon**: アイコン表示（Iconifyベース）
- **astro-seo**: SEO設定（OGP、Twitter Cardなど）
- **Partytown**: Google Analyticsのオフメイン実行（パフォーマンス最適化）

### レイアウトとコンポーネント

- `src/layouts/Layout.astro`: 全ページ共通のベースレイアウト。SEO設定、favicon、Google Analyticsトラッキングコードを含む
- `src/pages/index.astro`: トップページ。プロフィール画像、リンク集、プロジェクト一覧で構成
- `src/components/Links.astro`: 外部リンク集（SNS、サービスへのリンク）
- `src/components/Projects.astro`: プロジェクト紹介カード

### 設定の重要事項

- サイトURL（`site`）は[astro.config.mjs:8](astro.config.mjs#L8)で `https://mtane0412.me` に設定されており、カノニカルURLやOGP画像URLの生成に使用されます
- TypeScript設定は`astro/tsconfigs/strict`を継承しています
- ビルドコマンド（`npm run build`）は型チェック（`astro check`）を含むため、型エラーがあるとビルドが失敗します

## 開発時の注意事項

- 画像は`src/images/`に配置し、Astroの`Image`コンポーネントで最適化して使用してください
- 静的アセット（favicon、robots.txtなど）は`public/`に配置します
- コンポーネントの変更時は開発サーバーが自動リロードします
