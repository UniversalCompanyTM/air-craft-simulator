import { extractText } from 'unpdf';
import { readFileSync, writeFileSync } from 'node:fs';

const path = 'C:\\Users\\USER\\OneDrive\\Documents\\MIT\\complete_aircraft_registry_1903-2026.pdf';
const buf = readFileSync(path);
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const result = await extractText(ab);
const pages = Array.isArray(result.text) ? result.text : [result.text];
const full = pages.join('\n\n===== PAGE BREAK =====\n\n');
writeFileSync('C:\\Users\\USER\\aircraft\\aircraft-registry-1903-2026.txt', full, 'utf8');
console.log(`OK: ${result.totalPages} pages, ${full.length} chars -> aircraft-registry-1903-2026.txt`);
