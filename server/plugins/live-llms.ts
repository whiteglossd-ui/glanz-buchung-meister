import { definePlugin } from "nitro";
import { withLiveLlms } from "../live-llms.ts";

export default definePlugin((app) => {
  app.fetch = withLiveLlms(app.fetch) as typeof app.fetch;
});
