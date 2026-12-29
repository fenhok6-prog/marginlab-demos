'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto')
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8'))
const names=fs.readdirSync(__dirname,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>path.relative(__dirname,path.join(x.parentPath,x.name)).replaceAll('\\','/')).filter(n=>n!=='manifest.json').sort()
assert.equal(manifest.id,'B1-01256')
assert.deepEqual(names,manifest.files.map(f=>f.path))
for(const f of manifest.files){
 const buf=fs.readFileSync(path.join(__dirname,f.path))
 assert.equal(buf.length,f.bytes,f.path)
 assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),f.sha256,f.path)
}
assert.deepEqual(require('./inputs/levels.js').levels.map(l=>l.grid),manifest.maps)
console.log('PASS manifest '+manifest.id+' '+names.length+' files checked')
