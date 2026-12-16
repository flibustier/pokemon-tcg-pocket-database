/**
 * Adds or updates a set from the HTML of its pokemon-zone.com page, in one command.
 *
 * 1. In the browser, copy the HTML of the cards of the set (or of PROMO-C): pokemon-zone.com refuses scripts
 * 2. `bun run update-set`, or `bun run update-set "Pack name"` once per pack when the set has several packs
 *
 * The HTML is read from the clipboard when there are cards in it (then saved to scraps.html), else from scraps.html.
 * The names of the set, its release date and the packs of the promo cards come from Bulbapedia.
 * It can be run again at any time: what is already there is kept.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import * as cheerio from "cheerio";
import prettier from "prettier";
import rarities from "../dist/rarities.json";

type Card = {
  set: string;
  number: number;
  rarity: string;
  image: string;
  name: string;
  packs?: string[];
};
type CardSet = {
  code: string;
  releaseDate: string;
  count?: number;
  name: Record<string, string>;
  packs: string[];
};

const HTML_FILE = "./scraps.html";
const CARDS_FILE = "./dist/cards.json";
const SETS_FILE = "./dist/sets.json";
// Language of the database => languages of Bulbapedia, in order of preference
const LANGUAGES: Record<string, string[]> = {
  fr: ["fr"],
  de: ["de"],
  es: ["es", "es_eu"],
  it: ["it"],
  pt: ["pt_br"],
  ja: ["ja"],
  ko: ["ko"],
  zh: ["zh_cmn"],
};

const readJson = (path: string) => JSON.parse(fs.readFileSync(path, "utf-8"));
const writeJson = async (path: string, data: unknown) =>
  fs.writeFileSync(
    path,
    await prettier.format(JSON.stringify(data), { parser: "json" }),
  );
const step = (title: string) => console.log(`\n▶ ${title}`);
const run = (script: string, ...args: string[]) =>
  execFileSync("bun", [`./scripts/${script}.ts`, ...args], {
    stdio: "inherit",
  });

const warnings: string[] = [];

// --- The HTML
const readClipboard = () => {
  try {
    return execFileSync("pbpaste", {
      encoding: "utf-8",
      env: { ...process.env, LC_CTYPE: "UTF-8" },
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    return ""; // not on macOS
  }
};

const clipboard = readClipboard();
const isFromClipboard = clipboard.includes("card-grid__cell");
if (isFromClipboard) fs.writeFileSync(HTML_FILE, clipboard);

const $ = cheerio.load(fs.readFileSync(HTML_FILE, "utf-8"));
// "Oddish Common - Legend of the Silver Ocean (C2) #1"
const found = new Map<string, string>();
$(".card-grid__cell img").each((_, image) => {
  const [, name, code] =
    / - (.+) \(([^()]+)\) #\d+$/.exec($(image).attr("alt") ?? "") ?? [];
  const slug = $(image)
    .closest("a")
    .attr("href")
    ?.split("/")
    .filter(Boolean)[1];
  if (!slug) return;
  // Same codes as scraps.ts
  const set = /^(promo|sp)/i.test(slug)
    ? slug.toUpperCase()
    : slug[0].toUpperCase() + slug.slice(1);
  if (!found.has(set)) found.set(set, code ? name : set);
});
if (found.size !== 1) {
  console.error(
    `Expected the cards of one set, found: ${[...found.keys()].join(", ") || "none"}`,
  );
  process.exit(1);
}
const [[code, pageName]] = found;
const isPromo = code.startsWith("PROMO-");
console.log(
  `${code}, ${$(".card-grid__cell").length} cards in the ${isFromClipboard ? "clipboard" : "file scraps.html"}`,
);

// --- Bulbapedia
const key = (name: string) => name.replaceAll("’", "'").trim();
const clean = (name: string) => name.replaceAll("'", "’").trim();

const sets: Record<string, CardSet[]> = readJson(SETS_FILE);
const known = Object.values(sets)
  .flat()
  .find((set) => set.code === code);

const title = isPromo
  ? `Promo-${code.at(-1)}`
  : key(known?.name.en ?? pageName);
const response = await fetch(
  `https://bulbapedia.bulbagarden.net/w/api.php?${new URLSearchParams({
    action: "parse",
    page: `${title} (TCG Pocket)`,
    prop: "wikitext",
    redirects: "1",
    format: "json",
    formatversion: "2",
  })}`,
);
// What is not announced yet is in comments
const wikitext: string =
  ((await response.json()) as any).parse?.wikitext.replace(
    /<!--[\s\S]*?-->/g,
    "",
  ) ?? "";
if (!wikitext)
  warnings.push(
    `No page "${title} (TCG Pocket)" on Bulbapedia: complete ${code} by hand in sets.json`,
  );

const field = (text: string, name: string) =>
  new RegExp(`^\\|\\s*${name}\\s*=(.*)$`, "m").exec(text)?.[1].trim();
const namesTable = wikitext.split(/==\s*In other languages\s*==/)[1] ?? "";
const names = Object.fromEntries(
  Object.entries(LANGUAGES).flatMap(([lang, codes]) => {
    // |ja=銀海の伝説 ''Ginkai no Densetsu''
    const name = codes
      .map((code) => field(namesTable, code)?.split("''")[0])
      .find(Boolean);
    return name ? [[lang, clean(name)]] : [];
  }),
);
// The last date is the worldwide one
const release = field(wikitext, "release")
  ?.match(/[A-Z][a-z]+ \d{1,2}, \d{4}/g)
  ?.at(-1);
const releaseDate =
  release && new Date(`${release} UTC`).toISOString().slice(0, 10);
// "Dialga booster pack (front)", "Dialga booster pack (back)"
const artworks = (wikitext.split(/===\s*Pack artwork\s*===/)[1] ?? "").split(
  "}}",
)[0];
const packArtworks = [...artworks.matchAll(/^\|caption\d+=(.*)$/gm)]
  .map(([, caption]) => caption)
  .filter((caption) => !caption.includes("(back)"));

const listed = new Map<number, { name?: string; pack?: string }>();
for (const line of wikitext.split("\n")) {
  // | 002/P-C || {{TCG ID|Promo-C|Deoxys|2}} || … || [[…|Promo Pack C Series Vol. 1]]
  const number = /^\|\s*(\d{3})\/[\w-]+\s*\|\|/.exec(line)?.[1];
  if (!number) continue;
  listed.set(Number(number), {
    name: /\{\{TCG ID\|[^|]*\|([^|}]*)\|/.exec(line)?.[1],
    pack: /Promo Pack ((?:[A-Z] Series )?Vol\. \d+)/.exec(line)?.[1],
  });
}

// --- The pack
const packName = isPromo
  ? undefined
  : (process.argv[2] ??
    (known
      ? known.packs.length === 1
        ? known.packs[0]
        : undefined
      : packArtworks.length < 2
        ? clean(pageName)
        : undefined));
if (!isPromo && !packName) {
  const packs = known?.packs ?? packArtworks;
  console.error(
    `${code} has several packs (${packs.join(", ")}): copy the cards of one, then give its name`,
  );
  process.exit(1);
}

step(`Cards${packName ? `, pack "${packName}"` : ""}`);
run("scraps", "scraps", ...(packName ? [packName] : []));

const cards: Card[] = readJson(CARDS_FILE);
const setCards = cards.filter((card) => card.set === code);
if (isPromo) {
  for (const card of setCards) {
    const pack = listed.get(card.number)?.pack;
    if (!pack || card.packs?.length) continue;
    card.packs = [pack];
    console.log(`${code}-${card.number} ${card.name}: ${pack}`);
  }
  await writeJson(CARDS_FILE, cards);
}

step("sets.json");
const packs = packName
  ? [packName]
  : setCards.flatMap((card) => card.packs ?? []);
if (known) {
  known.name = { en: known.name.en, ...names, ...known.name };
  known.packs = [...new Set([...known.packs, ...packs])];
  if (known.count !== undefined) known.count = setCards.length;
} else {
  if (!releaseDate)
    warnings.push("Release date not found: today's date was used");
  const series = code.startsWith("SP")
    ? "Special"
    : isPromo
      ? code.at(-1)!
      : code[0];
  const list = (sets[series] ??= []);
  // The promos stay last
  const index = list.findIndex((set) => set.code.startsWith("PROMO-"));
  list.splice(index === -1 || isPromo ? list.length : index, 0, {
    code,
    releaseDate: releaseDate ?? new Date().toISOString().slice(0, 10),
    ...(isPromo ? {} : { count: setCards.length }),
    name: { en: clean(pageName), ...names },
    packs: [...new Set(packs)],
  });
}
await writeJson(SETS_FILE, sets);
const set = Object.values(sets)
  .flat()
  .find((set) => set.code === code)!;
console.log(JSON.stringify(set, null, 2));

step("Images");
run("download-images");
// The logos refused to scripts are opened in Chrome, and imported while the rest runs
const logos = fs.existsSync("./missings.txt")
  ? Bun.spawn(["bun", "./scripts/import-logos.ts"], {
      stdio: ["ignore", "inherit", "inherit"],
    })
  : undefined;

const untranslated = new Map<string, Set<string>>();
for (const lang of Object.keys(LANGUAGES)) {
  step(`Names of the cards: ${lang}`);
  const output = execFileSync("bun", ["./scripts/translate.ts", lang], {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  process.stdout.write(output);
  // "Left in English, 2 names: Alder, Rainbow Cave"
  const left = /^Left in English, \d+ names: (.*)$/m
    .exec(output)?.[1]
    .split(", ");
  for (const { name } of setCards) {
    if (left?.includes(name))
      untranslated.set(name, (untranslated.get(name) ?? new Set()).add(lang));
  }
}

step("cards.extra.json");
run("extra-from-dotgg");

step("Build");
run("build");

await Bun.sleep(100); // the steps above block the events, the end of this one included
if (logos && logos.exitCode === null) {
  step("Set logos: waiting for those opened in Chrome");
}
await logos?.exited;

// --- What is left to do
const total = Number(field(wikitext, "cards")?.match(/\d+/)?.[0]);
if (total && setCards.length !== total) {
  warnings.push(
    `${setCards.length} cards here, ${total} released according to Bulbapedia`,
  );
}
const gaps = Array.from(
  { length: setCards.at(-1)?.number ?? 0 },
  (_, i) => i + 1,
).filter((number) => !setCards.some((card) => card.number === number));
if (gaps.length) warnings.push(`Missing numbers: ${gaps.join(", ")}`);
for (const card of setCards) {
  const name = listed.get(card.number)?.name;
  if (name && key(name) !== key(card.name)) {
    warnings.push(
      `${code}-${card.number} is "${card.name}" here, "${name}" on Bulbapedia`,
    );
  }
  if (!(card.rarity in rarities))
    warnings.push(
      `${code}-${card.number} ${card.name}: unknown rarity ${card.rarity}`,
    );
}
for (const [name, langs] of untranslated) {
  warnings.push(
    `${name} is still in English (${[...langs].join(", ")}): run this again when Bulbapedia has the page of the card`,
  );
}
// A name copied from another card in the sources: "Silver Feather" had the Korean name of "Sweet Honey"
const englishNames = new Map(
  cards.map((card) => [`${card.set}-${card.number}`, card.name]),
);
for (const lang of Object.keys(LANGUAGES)) {
  const translated = new Map<string, Set<string>>();
  for (const card of readJson(`./dist/cards.${lang}.json`) as Card[]) {
    const english = englishNames.get(`${card.set}-${card.number}`)!;
    translated.set(
      card.name,
      (translated.get(card.name) ?? new Set()).add(english),
    );
  }
  for (const [name, english] of translated) {
    if (english.size > 1)
      warnings.push(
        `"${name}" (${lang}) is the name of several cards: ${[...english].join(", ")}`,
      );
  }
}
const missingLanguages = Object.keys(LANGUAGES).filter(
  (lang) => !set.name[lang],
);
if (missingLanguages.length)
  warnings.push(`Name of the set missing in: ${missingLanguages.join(", ")}`);

const missingImages = setCards.filter(
  (card) => !fs.existsSync(`./dist/images/cards/${card.image}`),
);
if (missingImages.length)
  warnings.push(
    `${missingImages.length} card images missing, see the errors above`,
  );
if (
  fs.existsSync("./missings.txt") &&
  fs.readFileSync("./missings.txt", "utf-8").includes(`_${code}_`)
) {
  warnings.push(
    "Set logos missing: `bun run import-logos` opens them again in Chrome, save each one with ⌘S",
  );
}
if (!isPromo) {
  for (const pack of set.packs.filter(
    (pack) => !fs.existsSync(`./dist/images/packs/${pack}.webp`),
  )) {
    warnings.push(
      `Pack image missing: dist/images/packs/${pack}.webp (160x256)`,
    );
  }
}
const extra: Card[] = readJson("./dist/cards.extra.json");
const missingExtra =
  setCards.length - extra.filter((card) => card.set === code).length;
if (missingExtra) {
  warnings.push(
    `${missingExtra} cards not in cards.extra.json, so without element or HP on the website: wait for dotgg, then \`bun run extra\``,
  );
}

console.log(`\n✅ ${code} ${set.name.en}: ${setCards.length} cards`);
if (warnings.length)
  console.log(
    `Left to do:\n${warnings.map((warning) => `  - ${warning}`).join("\n")}`,
  );
