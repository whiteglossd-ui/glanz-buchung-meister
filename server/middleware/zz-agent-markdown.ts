import llms from "../../public/llms.txt?raw";
import { addHomepageLinkHeader, markdownResponse } from "../agent-discovery";

// Runs after security-headers.ts, so that middleware still wraps this response.
export default async function agentMarkdown(
  event: { url: URL; req: { method: string; headers: Headers } },
  next: () => unknown | Promise<unknown>,
) {
  const markdown = markdownResponse(
    event.url.pathname,
    event.req.method,
    event.req.headers.get("accept"),
    llms,
  );
  if (markdown) return markdown;
  const result = await next();
  addHomepageLinkHeader(event.url.pathname, result);
  return result;
}
