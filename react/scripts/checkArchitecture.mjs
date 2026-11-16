import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.cwd();
const sourceRoot = join(root, 'src');
const failures = [];

function walk(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function display(path) {
  return relative(root, path).split(sep).join('/');
}

function fail(path, message) {
  failures.push(`${display(path)}: ${message}`);
}

const files = walk(sourceRoot);
const featureComponents = files.filter(
  (path) => path.includes(`${sep}features${sep}`) && path.endsWith('.tsx')
);
const routeEntries = files.filter(
  (path) => path.includes(`${sep}app${sep}`) && path.endsWith(`${sep}index.tsx`)
);

for (const path of routeEntries) {
  const source = readFileSync(path, 'utf8');
  for (const forbidden of ['useState(', 'useReducer(', '<Dialog', '<DataListTable']) {
    if (source.includes(forbidden)) {
      fail(path, `route entry owns UI state (${forbidden}); move it to a feature component`);
    }
  }
}

for (const path of featureComponents) {
  const source = readFileSync(path, 'utf8');
  const isExample = path.includes(`${sep}features${sep}examples${sep}`);
  const hasForm = source.includes('<form');
  const usesAppForm = source.includes('useAppForm');
  const isInteractionException = source.includes('page-convention: interaction-form');

  if (hasForm && !usesAppForm && !isInteractionException) {
    fail(path, 'data-entry form must use useAppForm with a Zod schema');
  }

  if (usesAppForm && !isExample && !/schemas\//.test(source)) {
    fail(path, 'business form schema must live in a schemas/ module');
  }

  if (source.includes('DialogContent') && hasForm) {
    if (!source.includes('DialogHeader')) fail(path, 'form dialog is missing DialogHeader');
    if (!source.includes('DialogFooter')) fail(path, 'form dialog is missing DialogFooter');
  }

  if (source.includes('ColumnDef') && path.endsWith('Page.tsx') && !source.includes('DataListTable')) {
    fail(path, 'list page with ColumnDef must render the shared DataListTable');
  }
}

for (const path of files.filter((path) => path.includes(`${sep}features${sep}`) && /schema\.ts$/i.test(path))) {
  if (!path.includes(`${sep}schemas${sep}`)) {
    fail(path, 'feature schemas must live in a schemas/ directory');
  }
}

if (failures.length) {
  console.error('Architecture convention check failed:\n');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  `Architecture conventions passed (${routeEntries.length} routes, ${featureComponents.length} feature components).`
);
