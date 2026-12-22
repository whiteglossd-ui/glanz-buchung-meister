import llms from "../../public/llms.txt?raw";
import { serverFetch } from "nitro/app";
import { liveLlms } from "../live-llms.ts";
import {
  addAgentLinkHeader,
  markdownResponse,
  pageMarkdownResponse,
  wantsPageMarkdown,
} from "../agent-discovery.ts";

// Runs after security-headers.ts, so that middleware still wraps this response.
export default async function agentMarkdown(
  event: { url: URL; req: { method: string; headers: Headers } },
  next: () => unknown | Promise<unknown>,
) {
  const { pathname } = event.url;
  const { method, headers } = event.req;
  const accept = headers.get("accept");
  const home = markdownResponse(pathname, method, accept, llms);
  if (home) {
    const live = await liveLlms(serverFetch, event.url.href);
    return live ? markdownResponse(pathname, method, accept, await live.text()) : home;
  }
  if (wantsPageMarkdown(pathname, method, accept)) {
    // Start renders only HTML requests; render the page as HTML, then convert it.
    try {
      headers.set("accept", "text/html");
    } catch {
      return next();
    }
    const result = await next();
    return (await pageMarkdownResponse(result, pathname, method)) ?? result;
  }
  const result = await next();
  addAgentLinkHeader(pathname, result);
  return result;
}
