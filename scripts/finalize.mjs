import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const assets=(await readdir('dist/assets')).map(file=>'/assets/'+file);
const version=createHash('sha256').update(assets.join()).digest('hex').slice(0,12);
const sw=(await readFile('dist/sw.js','utf8')).replace('podwave-v1','podwave-'+version).replace(/\/\* BUILD_ASSETS \*\/ \[[^;]+\]/,JSON.stringify(['/', '/manifest.webmanifest','/icon-192.png','/icon-512.png',...assets]));
await writeFile('dist/sw.js',sw);
