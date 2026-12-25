#!/usr/bin/env node
// Bundlers such as Vite leave import(`./grammars/${language}.js`) alone in
// dependencies, so the grammars go missing from the app's build. Spell out one
// literal import per grammar in the unminified modules, which bundlers can
// follow and split. The minified bundles keep the short form: they are loaded
// straight from a server or CDN, next to their grammars.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = new URL("../dist/", import.meta.url);
const dynamicImport = "import(`./grammars/${language}.js`)";

const imports = readdirSync(new URL("grammars/", dist))
  .filter(file => file.endsWith(".js"))
  .sort()
  .map(file => `  "${file.slice(0, -3)}": () => import("./grammars/${file}")`)
  .join(",\n");

for (const name of ["grammar-dependencies.js", "microlighter.js", "micro-lighter-element.js"]) {
  const file = new URL(name, dist);
  const code = readFileSync(file, "utf8");
  if (code.split(dynamicImport).length !== 2) {
    throw new Error(`Expected one dynamic grammar import in ${fileURLToPath(file)}`);
  }
  // The map goes first: the auto-run bundles use it while they load.
  writeFileSync(file, `const grammarImports = {
  __proto__: null,
${imports}
};

${code.replace(
    dynamicImport,
    "(grammarImports[language] || (() => Promise.reject()))()"
  )}`);
}
