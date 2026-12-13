/**
 * Parsers for the official Baraba Ride pages on toy.bandai.co.jp. Only factual
 * fields are extracted — never description prose. Shot URLs are read so the
 * runner can publish the shots to the image CDN; they are not persisted.
 */
import * as cheerio from 'cheerio';
import type { ContentsKey, Price, Product, ProductType, Style } from '../../src/lib/br/types.ts';

export const SOURCE_ORIGIN = 'https://toy.bandai.co.jp';

/** Thrown when a page no longer exposes a field the catalog requires. */
export class CatalogParseError extends Error {
  product: string;
  field: string;

  constructor(product: string, field: string, detail: string) {
    super(`${product}: cannot parse ${field} — ${detail}`);
    this.name = 'CatalogParseError';
    this.product = product;
    this.field = field;
  }
}

export interface LineupEntry {
  code: string;
  style: Style | null;
  sourceId: string;
}

export interface ItemJa {
  code: string;
  type: ProductType;
  nameJa: string;
  price: Price;
  releaseDate: string;
  contents: Product['contents'];
  /** Source URLs of the official shots, in page order. Not persisted. */
  shotUrls: string[];
  /** Pixel side length of the shots, from their host. */
  shotSize: number;
  manualUrl?: string;
}

export interface ItemEn {
  code: string;
  nameEn: string;
}

// A product code is `BR-` then digits (`BR-01`) or capitals (`BR-CG`, a collab
// model); the lineup and title patterns below accept both as `BR-[0-9A-Z]+`.

const STYLE_CLASSES: Record<string, Style | null> = {
  '-upper': 'upper',
  '-spin': 'spin',
  '-dash': 'dash',
  '-tool': null,
};

const TYPES_JA: Record<string, ProductType> = {
  スターターセット: 'starter-set',
  ブースターセット: 'booster-set',
  セット: 'set',
  ブースターパック: 'booster-pack',
  ツール: 'tool',
};

/** Words the English site prints in capitals that stay capitalised when title-casing. */
const ACRONYMS = new Set(['DX']);

/** The stable manual link. The PDF behind it is served from a time-signed URL that expires. */
const MANUAL_URL = /^https:\/\/toy\.bandai\.co\.jp\/manuals\/pdf\.php\?id=\d+$/;

/**
 * An official shot, on either Bandai-controlled host: the launch lineup is
 * served from `assets-toy.bandai.co.jp` (the path carries an opaque token that
 * Bandai may rotate), the second wave from Bandai's Akamai CDN.
 */
const SHOT_URL = /^https:\/\/(assets-toy\.bandai\.co\.jp|bandai-a\.akamaihd\.net)\/\S+\.jpg$/;

/** Side length in pixels of the square shots each host serves, as measured on the source files. */
const SHOT_SIZE_BY_HOST: Record<string, number> = {
  'assets-toy.bandai.co.jp': 1500,
  'bandai-a.akamaihd.net': 1200,
};

/** Contents labels in output order. */
const CONTENTS_JA: [string, ContentsKey][] = [
  ['カウル', 'cowl'],
  ['バンパー', 'bumper'],
  ['タイヤ', 'tire'],
  ['シャーシ', 'chassis'],
  ['ライドチャージャー', 'charger'],
  ['シール', 'sticker'],
  ['本体', 'body'],
];

export function itemUrl(sourceId: string, lang: 'ja' | 'en' = 'ja'): string {
  return `${SOURCE_ORIGIN}/${lang}/item/${sourceId}/`;
}

/**
 * Reads the lineup page. The page renders the product list twice (desktop and
 * mobile blocks), so entries are deduped by code.
 */
export function parseLineup(html: string): LineupEntry[] {
  const $ = cheerio.load(html);
  const byCode = new Map<string, LineupEntry>();

  $('a.p-productsListLink').each((_, el) => {
    const link = $(el);
    const alt = link.find('img.p-productsListTit__img').attr('alt') ?? '';
    const code = alt.match(/^BR-[0-9A-Z]+/)?.[0];
    if (!code) {
      throw new CatalogParseError('lineup', 'code', `no BR code in "${alt}"`);
    }

    const sourceId = (link.attr('href') ?? '').match(/item\/([0-9_]+)\/?$/)?.[1];
    if (!sourceId) {
      throw new CatalogParseError(code, 'sourceId', `unexpected link "${link.attr('href')}"`);
    }

    const entry: LineupEntry = { code, style: lineupStyle(link, code), sourceId };
    const seen = byCode.get(code);
    if (seen && (seen.sourceId !== entry.sourceId || seen.style !== entry.style)) {
      throw new CatalogParseError(code, 'lineup', 'duplicate entries disagree');
    }
    byCode.set(code, entry);
  });

  if (byCode.size === 0) {
    throw new CatalogParseError('lineup', 'products', 'no products found');
  }
  return [...byCode.values()];
}

/**
 * A product listed with no style badge (a booster pack, a lucky box) has no
 * style. A badge naming an unknown style fails rather than being dropped.
 */
function lineupStyle(link: ReturnType<cheerio.CheerioAPI>, code: string): Style | null {
  const badge = link.find('.p-productsListVisual__style');
  if (badge.length === 0) return null;
  const classes = (badge.attr('class') ?? '').split(/\s+/);
  const styleClass = classes.find((c) => c in STYLE_CLASSES);
  if (!styleClass) {
    throw new CatalogParseError(code, 'style', `unknown style "${classes.join(' ')}"`);
  }
  return STYLE_CLASSES[styleClass];
}

function pageTitle($: cheerio.CheerioAPI): string {
  return $('title').text().split('|')[0].trim();
}

export function parseItemJa(html: string, code: string): ItemJa {
  const $ = cheerio.load(html);

  const title = pageTitle($);
  const titleMatch = title.match(/^バラバライド\s+(\S+)\s+(BR-[0-9A-Z]+)\s+(.+)$/);
  if (!titleMatch) {
    throw new CatalogParseError(code, 'name', `unexpected title "${title}"`);
  }
  const [, typeJa, titleCode, nameJa] = titleMatch;
  if (titleCode !== code) {
    throw new CatalogParseError(code, 'code', `item page is for ${titleCode}`);
  }
  const type = TYPES_JA[typeJa];
  if (!type) {
    throw new CatalogParseError(code, 'type', `unknown product type "${typeJa}"`);
  }

  const priceText = $('.price_stand').text();
  const priceMatch = priceText.match(/([\d,]+)円/);
  if (!priceMatch) {
    throw new CatalogParseError(code, 'price', `unexpected text "${priceText.trim()}"`);
  }
  const price: Price = {
    amount: Number(priceMatch[1].replaceAll(',', '')),
    currency: 'JPY',
    taxIncluded: priceText.includes('税込'),
  };

  const dateText = $('.price_date').text();
  const dateMatch = dateText.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!dateMatch) {
    throw new CatalogParseError(code, 'releaseDate', `unexpected text "${dateText.trim()}"`);
  }
  const releaseDate = `${dateMatch[1]}-${dateMatch[2].padStart(2, '0')}-${dateMatch[3].padStart(2, '0')}`;

  const manualUrl = parseManualUrl($, code);
  const shotUrls = parseShotUrls($, code);
  return {
    code,
    type,
    nameJa,
    price,
    releaseDate,
    contents: parseContents($, code),
    shotUrls,
    shotSize: shotSize(shotUrls, code),
    ...(manualUrl && { manualUrl }),
  };
}

/** Reads the main gallery. The page repeats the same shots in a thumbnail strip, which is skipped. */
function parseShotUrls($: cheerio.CheerioAPI, code: string): string[] {
  const urls = $('.main_itemImgGallery img')
    .map((_, el) => $(el).attr('src') ?? '')
    .get();
  if (urls.length === 0) {
    throw new CatalogParseError(code, 'images', 'no shots found');
  }
  const bad = urls.find((url) => !SHOT_URL.test(url));
  if (bad !== undefined) {
    throw new CatalogParseError(code, 'images', `unexpected shot "${bad}"`);
  }
  return urls;
}

/** The size every shot shares. Shots from both hosts in one product would leave crops ambiguous. */
function shotSize(urls: string[], code: string): number {
  const sizes = new Set(urls.map((url) => SHOT_SIZE_BY_HOST[new URL(url).host]));
  if (sizes.size !== 1) {
    throw new CatalogParseError(code, 'images', 'shots come from more than one host');
  }
  return [...sizes][0];
}

/** Reads the manual download button. Items without one have no manual. */
function parseManualUrl($: cheerio.CheerioAPI, code: string): string | undefined {
  const link = $('.manual_space a.downloadBtn');
  if (link.length === 0) return undefined;

  const href = link.attr('href') ?? '';
  if (link.length > 1 || !MANUAL_URL.test(href)) {
    throw new CatalogParseError(code, 'manualUrl', `unexpected link "${href}"`);
  }
  return href;
}

/** Reads the `［セット内容］` list — the lines of `・<label>…<count>` that follow it. */
function parseContents($: cheerio.CheerioAPI, code: string): Product['contents'] {
  const lines = ($('.description').html() ?? '')
    .split(/<br\s*\/?>/i)
    .map((line) => cheerio.load(line).text().trim());

  const start = lines.findIndex((line) => line.includes('セット内容'));
  const counts = new Map<ContentsKey, number>();
  for (const line of start === -1 ? [] : lines.slice(start + 1)) {
    const match = line.match(/^・(.+?)…(\d+)$/);
    if (!match) break;
    const key = CONTENTS_JA.find(([label]) => label === match[1])?.[1];
    if (!key) {
      throw new CatalogParseError(code, 'contents', `unknown item "${match[1]}"`);
    }
    counts.set(key, Number(match[2]));
  }
  if (counts.size === 0) {
    throw new CatalogParseError(code, 'contents', 'no contents list found');
  }

  const contents: Product['contents'] = {};
  for (const [, key] of CONTENTS_JA) {
    const count = counts.get(key);
    if (count !== undefined) contents[key] = count;
  }
  return contents;
}

export function parseItemEn(html: string, code: string): ItemEn {
  const title = pageTitle(cheerio.load(html));
  const match = title.match(/^BARABARIDE\s+.+?\s+(BR-[0-9A-Z]+)\s+(.+)$/);
  if (!match) {
    throw new CatalogParseError(code, 'nameEn', `unexpected title "${title}"`);
  }
  if (match[1] !== code) {
    throw new CatalogParseError(code, 'code', `English item page is for ${match[1]}`);
  }
  return { code, nameEn: titleCase(match[2]) };
}

/** The English site prints names in capitals: `STORM FALCON` → `Storm Falcon`, `DX` stays `DX`. */
function titleCase(text: string): string {
  return text
    .split(/\s+/)
    .map((word) => {
      if (ACRONYMS.has(word.toUpperCase())) return word.toUpperCase();
      const lower = word.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

/** Asset path of a product's nth shot (1-based). The image CDN location derives from it. */
export function productImagePath(code: string, shot: number): string {
  return `/assets/baraba-ride/products/${code}/${shot}.jpg`;
}

export function buildProduct(entry: LineupEntry, ja: ItemJa, en: ItemEn): Product {
  return {
    code: entry.code,
    nameEn: en.nameEn,
    nameJa: ja.nameJa,
    type: ja.type,
    style: entry.style,
    price: ja.price,
    releaseDate: ja.releaseDate,
    contents: ja.contents,
    images: ja.shotUrls.map((_, i) => productImagePath(entry.code, i + 1)),
    shotSize: ja.shotSize,
    sourceId: entry.sourceId,
    sourceUrl: itemUrl(entry.sourceId),
    ...(ja.manualUrl && { manualUrl: ja.manualUrl }),
  };
}

/** Numbered codes in number order, then lettered codes (`BR-CG`) alphabetically. */
function compareCodes(a: string, b: string): number {
  const na = Number(a.replace('BR-', ''));
  const nb = Number(b.replace('BR-', ''));
  if (Number.isNaN(na) || Number.isNaN(nb)) {
    return Number(Number.isNaN(na)) - Number(Number.isNaN(nb)) || a.localeCompare(b);
  }
  return na - nb;
}

/** Deterministic output: sorted by product code, fixed key order, trailing newline. */
export function serializeProducts(products: Product[]): string {
  const sorted = [...products].sort((a, b) => compareCodes(a.code, b.code));
  return `${JSON.stringify(sorted, null, 2)}\n`;
}
