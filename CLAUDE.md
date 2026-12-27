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
│   ├── data/        # 載せる言葉とリンク（profile.ts）、十字の星（constellations.ts）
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

- 黒地に白だけを使い、銀河の微塵の中にぼんやり現れる顔と、一つの言葉（`src/data/profile.ts` の `message`）だけを見せます。実績・スキル・自己紹介の文章は載せません
- 言葉は宮沢賢治「〔雨ニモマケズ〕」の結びの4行です。直前の「ミンナニデクノボートヨバレ」が、本人のタグライン "a useless member of society" と重なります
- 顔は、銀河の微塵が一時だけ集まったものとして見せます。約40秒かけて、ぼんやり現れ、ほどけ、また集まります。はっきり見せません。『農民芸術概論綱要』の「まづもろともにかがやく宇宙の微塵となりて無方の空にちらばらう」に基づきます
- 微塵の川の上流に北十字、下流に南十字と石炭袋（星のない暗い穴）を置きます。『銀河鉄道の夜』の旅の始まりと終わりです。星の並びは実際の座標（`src/data/constellations.ts`）から求めています
- 動きは静かに見せます。マウスには反応させません

### ページの仕組み

- 言葉・リンクを変えるときは `src/data/profile.ts` だけを編集します。言葉の行数や文字数を増やしたら、`src/styles/global.css` の `h1` の大きさを調整し、顔と重ならないか確認します
- `src/scripts/dot-field.ts` が粒をまき、`src/scripts/dot-shaders.ts`（WebGL2 のシェーダー）が動かして描きます。起動は `src/scripts/main.ts`、計算は `src/utils/dots.ts`（顔と粒）と `src/utils/galaxy.ts`（銀河と十字）にあります
- `data-clear-dots` を付けた要素のまわりには星を描きません（文字の近くの点が濁点に見えるため）
- `src/images/dots-garlic.png` は、`profile_garlic.png` の背景を抜いて白黒にした画像です。favicon も同じ画像から作っています
- `public/opengraph.webp` は、トップページを 1200×630 で撮影した画像です（開いてから約12秒後、顔が集まったとき）。見た目を変えたら撮り直します

### 設定の重要事項

- サイトURL（`site`）は[astro.config.mjs:6](astro.config.mjs#L6)で `https://mtane0412.me` に設定されており、カノニカルURLやOGP画像URLの生成に使用されます
- TypeScript設定は`astro/tsconfigs/strict`を継承しています
- ビルドコマンド（`npm run build`）は型チェック（`astro check`）を含むため、型エラーがあるとビルドが失敗します

## 開発時の注意事項

- 見た目を変えたら、横長・縦長・小さいスマホ・「視差効果を減らす」設定で確認してください
- 静的アセット（favicon、robots.txtなど）は`public/`に配置します
- コンポーネントの変更時は開発サーバーが自動リロードします
