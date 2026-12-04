import { extractText } from 'unpdf';
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'C:\\Users\\USER\\OneDrive\\Documents\\MIT\\global_aircraft_registry_1903_2026_complete.pdf';
const buf = readFileSync(path);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const result = await extractText(ab);
const pages = Array.isArray(result.text) ? result.text : [result.text];
const full = pages.join('\n\n===== PAGE BREAK =====\n\n');
writeFileSync('C:\\Users\\USER\\aircraft\\global-aircraft-registry-complete.txt', full, 'utf8');
console.log(`OK: ${result.totalPages} pages, ${full.length} chars -> global-aircraft-registry-complete.txt`);
