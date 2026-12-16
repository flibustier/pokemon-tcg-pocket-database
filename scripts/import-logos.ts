/**
 * Import the set logos listed in missings.txt (see download-images.ts), which
 * their host only gives to a browser: opens them in Chrome, then imports each
 * one from a local directory as soon as it has been saved there (⌘S).
 * The logos already saved are imported without opening anything.
 *
 * Usage: bun run import-logos [directory]   (default: ~/Downloads)
 */
import { execFileSync } from "child_process";
import { existsSync, rmSync } from "fs";
import { homedir } from "os";
import { basename, join } from "path";

const MISSINGS_FILE = join(__dirname, "../missings.txt");
const SETS_DIRECTORY = join(__dirname, "../dist/images/sets");
const LOGO_NAME = /^LOGO_expansion_[A-Za-z0-9-]+_[a-z]{2}_[A-Z]{2}\.webp$/;
// Give up when nothing has been saved for that long
const PATIENCE_MS = Number(process.env.LOGOS_PATIENCE_MS ?? 5 * 60 * 1000);

const isValidWebp = (bytes: Uint8Array): boolean =>
  bytes.length >= 12 &&
  Buffer.from(bytes.subarray(0, 4)).toString("ascii") === "RIFF" &&
  Buffer.from(bytes.subarray(8, 12)).toString("ascii") === "WEBP";

if (!existsSync(MISSINGS_FILE)) {
  console.error("No missings.txt found, run `bun run download` first");
  process.exit(1);
}

const source = process.argv[2] ?? join(homedir(), "Downloads");
const urls = (await Bun.file(MISSINGS_FILE).text())
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

const nameOf = (url: string) => basename(new URL(url).pathname);
const invalid = new Set<string>();

/** Imports what has been saved, returns what is still missing */
const importSaved = async (missing: string[]) => {
  const remaining: string[] = [];
  for (const url of missing) {
    const name = nameOf(url);
    const from = join(source, name);

    if (!LOGO_NAME.test(name) || !existsSync(from)) {
      remaining.push(url);
      continue;
    }

    const bytes = await Bun.file(from).bytes();
    if (!isValidWebp(bytes)) {
      if (!invalid.has(name)) {
        console.error(
          `Skipped ${name}: not a valid WebP image, delete it and save it again`,
        );
      }
      invalid.add(name);
      remaining.push(url);
      continue;
    }

    await Bun.write(join(SETS_DIRECTORY, name), bytes);
    console.log(`Imported ${name}`);
  }

  if (remaining.length > 0) {
    await Bun.write(MISSINGS_FILE, remaining.join("\n") + "\n");
  } else {
    rmSync(MISSINGS_FILE, { force: true });
  }
  return remaining;
};

let remaining = await importSaved(urls);

const toOpen = remaining.filter(
  (url) => url.startsWith("https://") && LOGO_NAME.test(nameOf(url)),
);
if (toOpen.length > 0) {
  try {
    execFileSync("open", ["-a", "Google Chrome", ...toOpen]);
    console.info(
      `${toOpen.length} logo(s) opened in Chrome: save each tab (⌘S) in ${source}, they are imported as they come`,
    );

    let lastImport = Date.now();
    while (remaining.length > 0 && Date.now() - lastImport < PATIENCE_MS) {
      await Bun.sleep(1000);
      const count = remaining.length;
      remaining = await importSaved(remaining);
      if (remaining.length < count) lastImport = Date.now();
    }
  } catch (err) {
    console.error(`Could not open Chrome (${err}), open the URLs by hand`);
  }
}

console.info(
  `${urls.length - remaining.length} logo(s) imported, ${remaining.length} still missing`,
);
if (remaining.length > 0) process.exitCode = 1;
