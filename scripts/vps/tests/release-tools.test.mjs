import assert from 'node:assert/strict'
import test from 'node:test'
import {mkdtempSync,mkdirSync,symlinkSync,existsSync,rmSync,utimesSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'

test('pruning deletes only selected disposable fixtures and protects explicit rollback/live/pending releases',()=>{
 const dir=mkdtempSync(join(tmpdir(),'iceland-release-test-')),root=join(dir,'releases'),current=join(dir,'current')
 try{
  mkdirSync(root);for(const name of ['live','rollback','old','pending'])mkdirSync(join(root,name))
  symlinkSync(join(root,'live'),current)
  // Deliberately misleading timestamps cannot change rollback selection.
  utimesSync(join(root,'rollback'),new Date(1),new Date(1))
  const run=args=>spawnSync('bash',[resolve('scripts/vps/prune-old-releases.sh'),...args],{env:{PATH:process.env.PATH,RELEASE_ROOT:root,CURRENT_LINK:current},encoding:'utf8'})
  assert.equal(run([]).status,1)
  assert.equal(run(['--rollback','rollback']).status,0)
  assert.equal(run(['--rollback','rollback','--candidate','old']).status,0);assert(existsSync(join(root,'old')))
  for(const target of ['live','rollback','../live']){
   assert.equal(run(['--rollback','rollback','--candidate','old','--candidate',target,'--apply']).status,1)
   assert(existsSync(join(root,'old')))
  }
  symlinkSync(join(root,'rollback'),join(root,'alias'))
  assert.equal(run(['--rollback','rollback','--candidate','alias','--apply']).status,1)
  const applied=run(['--rollback','rollback','--candidate','old','--apply']);assert.equal(applied.status,0,applied.stderr)
  assert(!existsSync(join(root,'old')))
  for(const name of ['live','rollback','pending'])assert(existsSync(join(root,name)))
 }finally{rmSync(dir,{recursive:true,force:true})}
})
