import { realpath, readFile } from "node:fs/promises";
import { dirname, delimiter, resolve } from "node:path";
import assert from "node:assert/strict";
export async function existingLhciPackage() {
  // npm exec exposes the already configured LHCI tool's executable through PATH.
  // Resolve its dependencies from that package, without adding project packages.
  for (const directory of (process.env.PATH || "").split(delimiter)) {
    let executable;
    try {
      executable = await realpath(resolve(directory, "lhci"));
    } catch {
      continue;
    }
    let parent = dirname(executable);
    for (let depth = 0; depth < 5; depth++) {
      const packagePath = resolve(parent, "package.json");
      try {
        const pkg = JSON.parse(await readFile(packagePath, "utf8"));
        if (pkg.name === "@lhci/cli") {
          assert.equal(
            pkg.version,
            "0.15.1",
            "Use the repository's existing pinned Lighthouse CI tool",
          );
          return packagePath;
        }
      } catch (error) {
        if (error.code === "ERR_ASSERTION") throw error;
      }
      parent = dirname(parent);
    }
  }
  throw new Error(
    "Run through npm exec --yes --package=@lhci/cli@0.15.1 -- node scripts/qa/check-lighthouse.mjs",
  );
}
