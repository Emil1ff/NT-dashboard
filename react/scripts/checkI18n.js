import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localeDirectory = path.join(projectRoot, 'src', 'core', 'i18n', 'locales');
const localeNames = ['az', 'en', 'ru'];

function readLocale(locale) {
  const filePath = path.join(localeDirectory, `${locale}.json`);
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function placeholders(value) {
  return [...value.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((match) => match[1]).sort();
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(entryPath);
    return /\.(?:ts|tsx)$/.test(entry.name) ? [entryPath] : [];
  });
}

const dictionaries = Object.fromEntries(localeNames.map((locale) => [locale, readLocale(locale)]));
const referenceKeys = Object.keys(dictionaries.az).sort();
const errors = [];

for (const locale of localeNames) {
  const keys = Object.keys(dictionaries[locale]).sort();
  const missing = referenceKeys.filter((key) => !(key in dictionaries[locale]));
  const extra = keys.filter((key) => !(key in dictionaries.az));
  if (missing.length) errors.push(`${locale}: missing keys: ${missing.join(', ')}`);
  if (extra.length) errors.push(`${locale}: extra keys: ${extra.join(', ')}`);

  for (const key of keys) {
    const value = dictionaries[locale][key];
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`${locale}: ${key} must be a non-empty string`);
      continue;
    }
    if (key in dictionaries.az) {
      const expected = placeholders(dictionaries.az[key]).join(',');
      const actual = placeholders(value).join(',');
      if (actual !== expected) {
        errors.push(`${locale}: ${key} placeholders (${actual}) do not match az (${expected})`);
      }
    }
  }
}

const sourceFiles = walk(path.join(projectRoot, 'src'));
const directKeys = new Set();
const pluralKeys = new Set();
for (const filePath of sourceFiles) {
  const source = fs.readFileSync(filePath, 'utf8');
  for (const match of source.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g)) directKeys.add(match[1]);
  for (const match of source.matchAll(/\btranslate\(\s*[^,]+,\s*['"]([^'"]+)['"]/g)) {
    directKeys.add(match[1]);
  }
  for (const match of source.matchAll(/\btp\(\s*['"]([^'"]+)['"]/g)) pluralKeys.add(match[1]);
}

for (const key of [...directKeys].sort()) {
  if (!(key in dictionaries.az)) errors.push(`source: missing translation key ${key}`);
}
for (const key of [...pluralKeys].sort()) {
  if (!referenceKeys.some((candidate) => candidate.startsWith(`${key}.`))) {
    errors.push(`source: missing plural translation variants for ${key}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`i18n check passed: ${referenceKeys.length} matching keys across az, en, and ru.`);
}
