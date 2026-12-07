import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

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

function applicationRoute(path) {
  const directory = relative(join(sourceRoot, 'app'), dirname(path));
  const segments = directory
    .split(sep)
    .filter((segment) => segment && !/^\(.+\)$/.test(segment));
  return `/${segments.join('/')}`;
}

function resolveSourceImport(fromPath, specifier) {
  const aliases = {
    '@app/': join(sourceRoot, 'app'),
    '@core/': join(sourceRoot, 'core'),
    '@features/': join(sourceRoot, 'features'),
    '@services/': join(sourceRoot, 'services'),
    '@shared/': join(sourceRoot, 'shared')
  };
  let base;
  if (specifier.startsWith('.')) base = resolve(dirname(fromPath), specifier);
  else {
    const alias = Object.keys(aliases).find((prefix) => specifier.startsWith(prefix));
    if (!alias) return null;
    base = join(aliases[alias], specifier.slice(alias.length));
  }
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx')
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function dependencyUsesApi(path, visited = new Set()) {
  if (visited.has(path)) return false;
  visited.add(path);
  const source = readFileSync(path, 'utf8');
  if (source.includes('@services/api/')) return true;
  const imports = [
    ...source.matchAll(/(?:from\s+|import\s*\()(['"])([^'"]+)\1/g)
  ].map((match) => match[2]);
  return imports.some((specifier) => {
    const dependency = resolveSourceImport(path, specifier);
    return dependency ? dependencyUsesApi(dependency, visited) : false;
  });
}

const routeFiles = new Map(routeEntries.map((path) => [applicationRoute(path), path]));
const accessPath = join(sourceRoot, 'core', 'access', 'accessConfig.ts');
const accessSource = readFileSync(accessPath, 'utf8');
const guardedRoutes = new Set([...accessSource.matchAll(/^\s*'(\/dashboard\/[^']+)':/gm)].map((match) => match[1]));
for (const [route, path] of routeFiles) {
  if (route.startsWith('/dashboard/') && !guardedRoutes.has(route.replace(/\[([^\]]+)\]/g, ':$1'))) {
    fail(path, `dashboard route has no access key: ${route}`);
  }
}

const navPath = join(sourceRoot, 'core', 'config', 'navConfig.ts');
const navSource = readFileSync(navPath, 'utf8');
const navRoutes = [
  ...new Set(
    [...navSource.matchAll(/url:\s*['"](\/dashboard[^'"]*)['"]/g)].map((match) => match[1])
  )
];
const businessRegistryPath = join(sourceRoot, 'services', 'api', 'pos', 'businessModuleApi.ts');
const businessRegistrySource = existsSync(businessRegistryPath)
  ? readFileSync(businessRegistryPath, 'utf8')
  : '';
const endpointManifestPath = join(sourceRoot, 'services', 'api', 'pos', 'posEndpoints.json');
const endpointPaths = new Set(
  existsSync(endpointManifestPath)
    ? JSON.parse(readFileSync(endpointManifestPath, 'utf8')).map((route) => route.path)
    : []
);

for (const match of businessRegistrySource.matchAll(/path:\s*'([^']+)'/g)) {
  const endpoint = `/api/v100/admin/${match[1]}`;
  if (!endpointPaths.has(endpoint)) {
    fail(
      businessRegistryPath,
      `registered dashboard source is absent from POS route manifest: ${endpoint}`
    );
  }
}

for (const path of files.filter((path) => !path.includes(`${sep}services${sep}api${sep}`))) {
  const source = readFileSync(path, 'utf8');
  if (/\b(?:posRequest|posCollection)\b/.test(source)) {
    fail(path, 'UI and state layers must call a domain adapter instead of the raw POS transport');
  }
}

for (const route of navRoutes) {
  const path = routeFiles.get(route);
  if (!path) {
    fail(navPath, `navigation route has no app page: ${route}`);
    continue;
  }
  const source = readFileSync(path, 'utf8');
  if (source.includes('<BusinessModuleRoute')) {
    if (!businessRegistrySource.includes(`'${route}'`)) {
      fail(path, `BusinessModuleRoute is missing from the typed API registry: ${route}`);
    }
    continue;
  }
  if (source.includes('<Navigate') || source.includes('architecture: frontend-only')) continue;
  if (!dependencyUsesApi(path)) {
    fail(path, `navigation page has no services/api adapter in its dependency graph: ${route}`);
  }
}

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
