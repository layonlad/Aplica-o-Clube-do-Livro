import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
const script=new URL('./build-mobile.mjs',import.meta.url)
function run(extra,args=['--local']){
 const root=mkdtempSync(join(tmpdir(),'mobile-build-test-'))
 try{
  mkdirSync(join(root,'ios'));mkdirSync(join(root,'bin'))
  writeFileSync(join(root,'.firebaserc'),JSON.stringify({projects:{default:'production-fixture'}}))
  writeFileSync(join(root,'release.json'),JSON.stringify({version:'1.8'}))
  for(const cmd of ['tsc','vite','node'])writeFileSync(join(root,'bin',cmd),'#!/bin/sh\nprintf "%s\\n" "'+cmd+'" "$@" >> "$CLUBE_BUILD_CAPTURE"\n',{mode:0o700})
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('VITE_')))
  const capture=join(root,'commands')
  const result=spawnSync(process.execPath,[script.pathname,...args],{cwd:root,encoding:'utf8',env:{...env,...extra,PATH:join(root,'bin')+':'+process.env.PATH,CLUBE_BUILD_CAPTURE:capture}})
  let commands='';try{commands=readFileSync(capture,'utf8')}catch{}
  return {status:result.status,stderr:result.stderr,commands}
 }finally{rmSync(root,{recursive:true,force:true})}
}
test('build local envia outDir ao Vite e ao coletor, não ao npm composto',()=>{
 const result=run({});assert.equal(result.status,0,result.stderr)
 assert.equal(result.commands,'tsc\n-b\nvite\nbuild\n--outDir\ndist-mobile\n--mode\ndevelopment\nnode\nscripts/collect-asset-licenses.mjs\ndist-mobile\n')
})
test('build local recusa substituir a API por um host externo',()=>{
 const result=run({VITE_API_URL:'https://unexpected.example'});assert.notEqual(result.status,0);assert.equal(result.commands,'')
})
test('build de staging remoto conserva a exigência de HTTPS',()=>{
 const result=run({VITE_FIREBASE_PROJECT_ID:'staging-fixture',VITE_FIREBASE_API_KEY:'test-key',VITE_FIREBASE_AUTH_DOMAIN:'staging-fixture.firebaseapp.com',VITE_API_URL:'http://localhost:3002',VITE_NATIVE_LINK_ORIGIN:'https://staging.example'},[])
 assert.notEqual(result.status,0);assert.match(result.stderr,/HTTPS/);assert.equal(result.commands,'')
})
