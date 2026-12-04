import { readFile,writeFile } from 'node:fs/promises';
import sharp from 'sharp';
// Editable master artwork lives in public/*.svg; derived assets stay in sync.
const icon=await readFile(new URL('../public/favicon.svg',import.meta.url));
await writeFile(new URL('../src/app/icon.svg',import.meta.url),icon);
for(const size of [192,512])await sharp(icon).resize(size,size).png().toFile(new URL(`../public/brand/icon-${size}.png`,import.meta.url).pathname);
await sharp(icon).resize(180,180).flatten({background:'#F7F5EF'}).png().toFile(new URL('../src/app/apple-icon.png',import.meta.url).pathname);
const logo=await readFile(new URL('../public/logo.svg',import.meta.url),'utf8');
const artwork=logo.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
const social=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><path fill="#F7F5EF" d="M0 0h1200v630H0z"/><g transform="translate(171 158)">${artwork}</g><text x="600" y="463" text-anchor="middle" font-family="sans-serif" font-size="30" fill="#205D60">Make room for care.</text></svg>`;
await sharp(Buffer.from(social)).png().toFile(new URL('../public/brand/social.png',import.meta.url).pathname);
