'use strict'
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const assert=require('node:assert/strict')
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8'))
assert.equal(manifest.id,'B1-00033')
const paths=new Set()
for(const {file,bytes,sha256} of manifest.files){
  assert.ok(/^[a-zA-Z0-9_./-]+$/.test(file)&&!file.startsWith('/')&&!file.includes('..')&&!paths.has(file))
  paths.add(file)
  const buffer=fs.readFileSync(path.join(__dirname,file))
  assert.equal(buffer.length,bytes,file+' length')
  assert.equal(crypto.createHash('sha256').update(buffer).digest('hex'),sha256,file+' checksum')
}
for(const f of ['brief/commission.md','inputs/shop.js','reference/index.html','reference/shop.css','reference/store.js','reference/shop-ui.js','rubric/checklist.md','SOURCES.md']) assert.ok(paths.has(f),f)
const found=[]
function visit(folder=''){
  for(const entry of fs.readdirSync(path.join(__dirname,folder),{withFileTypes:true})){
    const rel=folder?folder+'/'+entry.name:entry.name
    assert.ok(!entry.isSymbolicLink(),'Unexpected link: '+rel)
    if(entry.isDirectory()) visit(rel)
    else if(rel!=='manifest.json') found.push(rel)
  }
}
visit()
assert.deepEqual(found.sort(),Array.from(paths).sort(),'Files must match manifest exactly')
console.log(manifest.id+' '+manifest.version+' | '+paths.size+' files verified (SHA-256).')
