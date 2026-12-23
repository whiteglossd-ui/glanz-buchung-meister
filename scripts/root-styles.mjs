const PRELOAD_LIST = /m\.f=\[([^\]]*)\]/;

/**
 * Replaces the root stylesheet in Vite's preload list of a chunk with the start
 * script. The list length stays the same because the chunk refers to positions.
 */
export function withoutRootStyles(code, rootStyles, startScript) {
  return code.replace(PRELOAD_LIST, (match, list) => {
    let next = list;
    for (const file of rootStyles)
      next = next.replaceAll(JSON.stringify(file), JSON.stringify(startScript));
    return next === list ? match : `m.f=[${next}]`;
  });
}
