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
| `npm run lint` | Lintを実行 |
| `npm test` | テストを実行 |
| `npm run astro check` | TypeScript型チェックとAstroファイルの検証 |

## アーキテクチャ

### プロジェクト構造

```
/
├── public/          # 静的アセット（favicon、opengraph画像など）
├── src/
│   ├── components/  # 再利用可能なAstroコンポーネント
│   ├── data/        # 載せる言葉とリンク（profile.ts）
│   ├── images/      # ドットの元になる画像
│   ├── layouts/     # レイアウトコンポーネント
│   ├── pages/       # ページルート（index.astroがトップページ）
│   ├── scripts/     # ブラウザで動くスクリプト（ドットの描画）
│   ├── styles/      # 全体のスタイル（global.css）
│   └── utils/       # DOMに依存しない計算
└── astro.config.mjs # Astro設定ファイル
```

### 主要な統合機能

- **astro-seo**: SEO設定（OGP、Twitter Cardなど）
- **Partytown**: Google Analyticsのオフメイン実行（パフォーマンス最適化）
- **@fontsource/zen-kaku-gothic-new**: 書体 / **zen-old-mincho**: 書体（自サイトから配信）

### デザインの方針

- 黒地に白だけを使い、ドットで描いた顔と、一つの言葉（`src/data/profile.ts` の `message`）だけを見せます。実績・スキル・自己紹介の文章は載せません
- 言葉は宮沢賢治「〔雨ニモマケズ〕」の結びの4行です。直前の「ミンナニデクノボートヨバレ」が、本人のタグライン "a useless member of society" と重なります
- 顔の点がところどころ消えて灯る動きは、『春と修羅』序の「せはしくせはしく明滅しながら」に基づきます

### ページの仕組み

- 言葉・リンクを変えるときは `src/data/profile.ts` だけを編集します。言葉の行数や文字数を増やしたら、`src/styles/global.css` の `h1` の大きさを調整し、顔と重ならないか確認します
- `src/scripts/dot-field.ts` がドットを描き、`src/scripts/main.ts` が起動します。計算は `src/utils/dots.ts` にあります
- `data-clear-dots` を付けた要素のまわりには点を描きません（文字の近くの点が濁点に見えるため）
- `src/images/dots-garlic.png` は、`profile_garlic.png` の背景を抜いて白黒にした画像です。favicon も同じ画像から作っています
- `public/opengraph.webp` は、トップページを 1200×630 で撮影した画像です。見た目を変えたら撮り直します

### 設定の重要事項

- サイトURL（`site`）は[astro.config.mjs:6](astro.config.mjs#L6)で `https://mtane0412.me` に設定されており、カノニカルURLやOGP画像URLの生成に使用されます
- TypeScript設定は`astro/tsconfigs/strict`を継承しています
- ビルドコマンド（`npm run build`）は型チェック（`astro check`）を含むため、型エラーがあるとビルドが失敗します

## 開発時の注意事項

- 見た目を変えたら、横長・縦長・小さいスマホ・「視差効果を減らす」設定で確認してください
- 静的アセット（favicon、robots.txtなど）は`public/`に配置します
- コンポーネントの変更時は開発サーバーが自動リロードします
