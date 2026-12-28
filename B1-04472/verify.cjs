'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const manifest=require('./manifest.json');
assert.equal(manifest.task,13483);
assert.equal(manifest.exercise,'B1-04472');
assert.equal(manifest.parameters,require('./inputs/parameters.json').version);
const paths=[];
function visit(base){
  for(const item of fs.readdirSync(path.join(__dirname,base),{withFileTypes:true})){
    const name=base?base+'/'+item.name:item.name;
    assert.ok(!item.isSymbolicLink(),'Unexpected link: '+name);
    if(item.isDirectory())visit(name);
    else if(name!=='manifest.json')paths.push(name);
  }
}
visit('');
assert.deepEqual(paths.sort(),Object.keys(manifest.sha256).sort());
for(const name of paths){
  const content=fs.readFileSync(path.join(__dirname,name));
  assert.equal(crypto.createHash('sha256').update(content).digest('hex'),manifest.sha256[name],name);
}
console.log('PASS',manifest.exercise,manifest.version,paths.length,'files, SHA-256');
