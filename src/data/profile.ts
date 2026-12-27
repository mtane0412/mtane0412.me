/**
 * サイトに載せるプロフィールのデータ
 *
 * 文章やリンクを変えるときは、このファイルだけを編集します。
 */

export interface Link {
  label: string;
  url: string;
}

export const profile = {
  name: 'Masayuki Tanenobu',
  description: 'a useless member of society',
};

/**
 * このサイトで伝える、ただ一つの言葉（1要素が縦書きの1行）
 *
 * 宮沢賢治「〔雨ニモマケズ〕」の結びの4行です。直前の行は「ミンナニデクノボートヨバレ」です。
 */
export const message = ['ホメラレモセズ', 'クニモサレズ', 'サウイフモノニ', 'ワタシハナリタイ'];

/** 常に表示するリンク */
export const mainLinks: Link[] = [
  { label: 'Blog', url: 'https://hanatane.net/' },
  { label: 'GitHub', url: 'https://github.com/mtane0412/' },
  { label: 'X', url: 'https://x.com/mtane0412/' },
  { label: 'Cosense', url: 'https://scrapbox.io/mtane0412/' },
];

/** 「More」にまとめるリンク */
export const otherLinks: Link[] = [
  { label: 'Twitch', url: 'https://www.twitch.tv/tanenob/' },
  { label: 'Discord', url: 'https://discord.gg/aWwM2TeENV' },
  { label: 'Bluesky', url: 'https://bsky.app/profile/mtane0412.me' },
  { label: 'Mastodon', url: 'https://fedibird.com/@mtane0412' },
  { label: 'Misskey', url: 'https://misskey.io/@mtane0412' },
  { label: 'Nostr', url: 'https://nostr.com/npub1nca6cct4ce6zhm5mxhufqjym696jdlyr6h7zq76fqlw5p0gnnyus35j2v3' },
  { label: 'Instagram', url: 'https://www.instagram.com/mtane0412/' },
  { label: 'Facebook', url: 'https://www.facebook.com/mtane0412/' },
  { label: 'mixi', url: 'https://mixi.jp/show_profile.pl?id=67379023' },
  { label: 'Steam', url: 'https://steamcommunity.com/id/tanenobu/' },
  { label: 'Duolingo', url: 'https://www.duolingo.com/profile/mtane0412' },
];

/** 応援してくれる人のためのリンク */
export const supportLinks: Link[] = [
  { label: 'Blog membership', url: 'https://hanatane.net/membership/' },
  { label: 'Twitch subscription', url: 'https://subs.twitch.tv/tanenob' },
  { label: 'Amazon wishlist', url: 'https://www.amazon.jp/hz/wishlist/ls/19Q7T4LW9YWUQ' },
  { label: 'Ethereum', url: 'https://etherscan.io/address/0xcB98e2e6E4ba08a52FDA790Cc83426163A93b7a7' },
];
