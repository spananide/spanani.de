// Measures how wide every fitted word is in Anybody 800, in em, for each width of the font. Writes site/widths.json.
// Run again when a word in site/content.mjs changes. Needs playwright: node measure.mjs <repo folder>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { webkit, chromium } from "playwright";
const R = process.argv[2], { T, SERVICES, SCENES, TOOL_TITLES } = await import(pathToFileURL(path.join(R, "site/content.mjs")));
const words = [...new Set([...T.de.words, ...T.en.words, ...["de", "en"].flatMap(l => [T[l].projectsTitle, T[l].servicesTitle, T[l].contactTitle, T[l].nfTitle]), ...SERVICES.flatMap(s => Object.values(s.name)), SCENES.de.page, SCENES.en.page, ...Object.values(TOOL_TITLES).flat(), "Impressum", "Datenschutzerklärung"])];
const font = fs.readFileSync(path.join(R, "assets/fonts/anybody-var.woff2")).toString("base64"), out = {};
const read = async b => { const p = await b.newPage(); await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:50% 150%}span{font:800 1000px A;white-space:nowrap;position:absolute}</style><span>x</span>`); return p.evaluate(async words => { await document.fonts.load('800 40px A'); const s = document.querySelector("span"), r = {}; for (const w of words) { s.textContent = w; r[w] = []; for (let x = 50; x <= 150; x += 5) { s.style.fontVariationSettings = `"wdth" ${x}`; r[w].push(+(s.getBoundingClientRect().width / 1000).toFixed(4)); } } return r; }, words); };
const [a, b] = [await webkit.launch(), await chromium.launch({ channel: "msedge" })], [x, y] = [await read(a), await read(b)]; await a.close(); await b.close();
let diff = 0; for (const w of words) x[w].forEach((v, i) => diff = Math.max(diff, Math.abs(v / y[w][i] - 1)));
fs.writeFileSync(path.join(R, "site/widths.json"), "{\n" + words.map(w => `  ${JSON.stringify(w)}: ${JSON.stringify(x[w])}`).join(",\n") + "\n}\n");
console.log(words.length, "words, Safari and Edge differ by at most", (diff * 100).toFixed(2) + " %"); console.log("Websites", x.Websites[0], x.Websites.at(-1), "Bots", x.Bots[0], x.Bots.at(-1));
