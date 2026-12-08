import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const assets=(await readdir('dist/assets')).map(file=>'./assets/'+file);
const version=createHash('sha256').update(assets.join()).update(await readFile('dist/sw.js')).update(await readFile('dist/index.html')).update(await readFile('dist/manifest.webmanifest')).digest('hex').slice(0,12);
const sw=(await readFile('dist/sw.js','utf8')).replace('podwave-v1','podwave-'+version).replace(/\/\* BUILD_ASSETS \*\/ \[[^;]+\]/,JSON.stringify(['./', './index.html', './manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',...assets]));
await writeFile('dist/sw.js',sw);
