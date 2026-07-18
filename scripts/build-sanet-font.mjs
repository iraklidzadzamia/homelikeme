import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import opentype from "opentype.js";

const source = process.argv[2];
const output = resolve(process.argv[3] ?? "public/fonts/sanet-georgian.otf");
const reproducibleTimestampSeconds = 946684800;

if (!source || !existsSync(source)) {
  console.error("Usage: node scripts/build-sanet-font.mjs /absolute/path/to/sanet.ttf [output.otf]");
  process.exit(1);
}

const legacyToMkhedruli = [
  ["a", "ა"], ["b", "ბ"], ["g", "გ"], ["d", "დ"], ["e", "ე"], ["v", "ვ"],
  ["z", "ზ"], ["T", "თ"], ["i", "ი"], ["k", "კ"], ["l", "ლ"], ["m", "მ"],
  ["n", "ნ"], ["o", "ო"], ["p", "პ"], ["J", "ჟ"], ["r", "რ"], ["s", "ს"],
  ["t", "ტ"], ["u", "უ"], ["f", "ფ"], ["q", "ქ"], ["R", "ღ"], ["y", "ყ"],
  ["S", "შ"], ["C", "ჩ"], ["c", "ც"], ["Z", "ძ"], ["w", "წ"], ["W", "ჭ"],
  ["x", "ხ"], ["j", "ჯ"], ["h", "ჰ"],
];

const font = opentype.loadSync(resolve(source));
const remapped = legacyToMkhedruli.map(([legacy, letter]) => {
  const glyph = font.charToGlyph(legacy);
  if (!glyph || glyph.index === 0) throw new Error(`Sanet source is missing the legacy "${legacy}" glyph`);
  return { glyph, unicode: letter.codePointAt(0) };
});
const space = font.charToGlyph(" ");

for (let index = 0; index < font.glyphs.length; index += 1) {
  const glyph = font.glyphs.get(index);
  glyph.unicode = undefined;
  glyph.unicodes = [];
}

space.unicode = 0x20;
space.unicodes = [0x20];
for (const { glyph, unicode } of remapped) {
  glyph.unicode = unicode;
  glyph.unicodes = [unicode];
}

font.names.fontFamily = { en: "Sanet Georgian" };
font.names.fontSubfamily = { en: "Regular" };
font.names.fullName = { en: "Sanet Georgian Regular" };
font.names.postScriptName = { en: "SanetGeorgian-Regular" };
font.names.preferredFamily = { en: "Sanet Georgian" };
font.names.preferredSubfamily = { en: "Regular" };
font.createdTimestamp = reproducibleTimestampSeconds;

mkdirSync(dirname(output), { recursive: true });
const NativeDate = globalThis.Date;
class ReproducibleDate extends NativeDate {
  constructor(...args) {
    super(...(args.length > 0 ? args : [reproducibleTimestampSeconds * 1000]));
  }

  static now() {
    return reproducibleTimestampSeconds * 1000;
  }
}

let fontBuffer;
try {
  // opentype.js always writes the current time into the head table, so freeze
  // Date only for synchronous serialization to keep the generated asset stable.
  globalThis.Date = ReproducibleDate;
  fontBuffer = Buffer.from(font.toArrayBuffer());
} finally {
  globalThis.Date = NativeDate;
}
writeFileSync(output, fontBuffer);

console.log(`Generated ${output} (${statSync(output).size} bytes, ${remapped.length} Georgian letters)`);
