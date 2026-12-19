import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = join(root, "public");
const original = join(dir, "logo.png");
const {width,height} = await sharp(original).metadata();
if (width !== 1254 || height !== 1254) throw Error("Le cadrage du logo doit être revu pour un nouveau visuel.");
const bg = "#ffffff";
const wordmark = await sharp(original).extract({left:40,top:367,width:1180,height:524}).png().toBuffer();
const emblem = await sharp(original).extract({left:46,top:375,width:455,height:510}).png().toBuffer();
const fit = (input,width,height) => sharp(input).resize(width,height,{fit:"contain",background:bg});
const icon = (size) => fit(emblem,size,size).ensureAlpha().png().toBuffer();
await mkdir(dir,{recursive:true});
await Promise.all([
  fit(wordmark,480,214).webp({quality:90}).toFile(join(dir,"brand-wordmark.webp")),
  fit(wordmark,512,512).webp({quality:90}).toFile(join(dir,"logo.webp")),
  ...[["brand-icon.png",96],["apple-touch-icon.png",180],["icon-192.png",192],["icon-512.png",512]]
    .map(async ([name,size]) => writeFile(join(dir,name),await icon(size))),
]);
const sizes=[16,32,48];
const pngs=await Promise.all(sizes.map(icon));
const ico=Buffer.alloc(6+16*sizes.length);
ico.writeUInt16LE(1,2);
ico.writeUInt16LE(sizes.length,4);
let offset=ico.length;
for(const [i,n] of sizes.entries()){
  const entry=6+i*16;
  ico[entry]=n;ico[entry+1]=n;
  ico.writeUInt16LE(1,entry+4);
  ico.writeUInt16LE(32,entry+6);
  ico.writeUInt32LE(pngs[i].length,entry+8);
  ico.writeUInt32LE(offset,entry+12);
  offset+=pngs[i].length;
}
await writeFile(join(root,"app","favicon.ico"),Buffer.concat([ico,...pngs]));
console.log("Logo web, emblème, icônes PWA et favicon générés.");
