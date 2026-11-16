import fs from "node:fs";
import path from "node:path";

import i18n, { locales } from "@/core/i18n";

/**
 * The i18n contract (D10 / Phase 6).
 *
 * Two failures this pins, both invisible at runtime until a user switches
 * language:
 *  1. en and hi must carry the *same key structure* — a missing Hindi key
 *     silently falls back to English mid-sentence
 *  2. every static `t("a.b")` in the source must resolve in both bundles —
 *     a typo renders the raw key name to the user
 */

type Tree = { [k: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): string[] =>
  Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [prefix + k] : flatten(v as Tree, `${prefix}${k}.`)
  );

const enKeys = flatten(locales.en as unknown as Tree);
const hiKeys = flatten(locales.hi as unknown as Tree);

describe("i18n bundles", () => {
  it("en and hi carry exactly the same keys", () => {
    const missingInHi = enKeys.filter((k) => !hiKeys.includes(k));
    const missingInEn = hiKeys.filter((k) => !enKeys.includes(k));
    expect({ missingInHi, missingInEn }).toEqual({ missingInHi: [], missingInEn: [] });
  });

  it("has no empty translations", () => {
    const empty = (tree: Tree, lang: string, prefix = ""): string[] =>
      Object.entries(tree).flatMap(([k, v]) =>
        typeof v === "string"
          ? v.trim().length === 0
            ? [`${lang}:${prefix}${k}`]
            : []
          : empty(v as Tree, lang, `${prefix}${k}.`)
      );
    expect([
      ...empty(locales.en as unknown as Tree, "en"),
      ...empty(locales.hi as unknown as Tree, "hi"),
    ]).toEqual([]);
  });

  it("resolves every static t() call in the source, in both languages", () => {
    const mobileRoot = path.join(__dirname, "..");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.tsx?$/.test(entry.name)) files.push(full);
      }
    };
    for (const dir of ["app", "features", "ui", "core"]) walk(path.join(mobileRoot, dir));

    // Static keys only: dynamic keys (t(`host.step${step}`)) fall back to the
    // key's defaultValue at the call site and are covered by their own screens.
    const used = new Set<string>();
    const staticRef = /(?<![a-zA-Z0-9_$])t\(\s*"([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)"/g;

    for (const file of files) {
      if (file.includes(`${path.sep}__tests__${path.sep}`)) continue;
      const source = fs.readFileSync(file, "utf8");
      for (const match of source.matchAll(staticRef)) used.add(match[1]);
    }

    const resolve = (tree: Tree, key: string): unknown =>
      key.split(".").reduce<unknown>((node, part) => (node as Tree)?.[part], tree);

    // A key resolves if it is a string, or a plural group — i18next stores
    // those as SIBLING keys (`nights_one` / `nights_other`), not nested.
    const resolves = (tree: Tree, key: string): boolean => {
      if (typeof resolve(tree, key) === "string") return true;
      return typeof resolve(tree, `${key}_other`) === "string";
    };

    const unresolved: string[] = [];
    for (const key of used) {
      if (!resolves(locales.en as unknown as Tree, key)) unresolved.push(`en:${key}`);
      if (!resolves(locales.hi as unknown as Tree, key)) unresolved.push(`hi:${key}`);
    }

    expect(used.size).toBeGreaterThan(150); // the pass moved real volume, not a token amount
    expect(unresolved).toEqual([]);
  });

  it("actually switches language at runtime", async () => {
    await i18n.changeLanguage("hi");
    expect(i18n.t("common.retry")).toBe(locales.hi.common.retry);
    await i18n.changeLanguage("en");
    expect(i18n.t("common.retry")).toBe(locales.en.common.retry);
  });
});
