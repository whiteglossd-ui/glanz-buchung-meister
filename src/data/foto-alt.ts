/** Bildbeschreibungen für Fotos, die der Betreiber im Panel ausgetauscht hat: Dateiadresse → Text. */
export const PHOTO_ALT_GLOBAL = "__WG_FOTOTEXTE__";
let alts: Record<string, string> = {};
export const setPhotoAlts = (next: Record<string, string>) => {
  alts = next;
};
export const photoAlts = () => alts;

/**
 * Läuft im Browser vor allen Modulen. Setzt die Beschreibung bei jedem Bild, dessen Foto ausgetauscht wurde,
 * auch nach einem Seitenwechsel. Zierbilder mit leerem `alt` bleiben leer.
 */
export const photoAltScript = (texts: Record<string, string>) =>
  `(()=>{const t=globalThis.${PHOTO_ALT_GLOBAL}=${JSON.stringify(texts).replace(/</g, "\\u003c")};` +
  `const s=i=>{const n=t[(i.getAttribute("src")||"").split("?")[0]];if(n&&i.alt&&i.alt!==n)i.alt=n};` +
  `const a=()=>document.querySelectorAll('img[src^="/media/"]').forEach(s);` +
  `new MutationObserver(a).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["src","alt"]});a()})()`;
