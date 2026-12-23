import { definePlugin } from "nitro";
import { withLiveFotos } from "../live-fotos.ts";

// Nitro liefert feste Dateien vor allen Middlewares aus. Ausgetauschte Fotos deshalb hier vorher einsetzen.
export default definePlugin((app) => {
  app.fetch = withLiveFotos(app.fetch) as typeof app.fetch;
});
