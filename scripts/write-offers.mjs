import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { offerFiles } from "../src/lib/offer-files.ts";

export { offerFiles };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [short, full] = offerFiles();
  writeFileSync(new URL("../public/llms.txt", import.meta.url), short);
  writeFileSync(new URL("../public/llms-full.txt", import.meta.url), full);
}
