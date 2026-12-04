import { extractText } from 'unpdf';
import { readFileSync, writeFileSync } from 'node:fs';

const buf = readFileSync('C:\\Users\\USER\\OneDrive\\Documents\\MIT\\complete aviation treatise.pdf');
const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const result = await extractText(ab);

// unpdf returns { totalPages, text: string[] | string }.
const pages = Array.isArray(result.text) ? result.text : [result.text];
const full = pages.join('\n\n===== PAGE BREAK =====\n\n');

writeFileSync('C:\\Users\\USER\\aircraft\\treatise.txt', full, 'utf8');
console.log(`OK: ${result.totalPages} pages, ${full.length} chars -> treatise.txt`);
