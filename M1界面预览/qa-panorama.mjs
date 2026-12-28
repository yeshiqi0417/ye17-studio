import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const args=process.argv.slice(2)
const from=+(args[0]||1),to=+(args[1]||44),shots=args.includes('--shots')
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:960}})
let errs=[]
p.on('pageerror',e=>errs.push(e.message))
p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())})
const base=pathToFileURL(process.cwd()+'/../M1全景交互版/index.html').href
for(let n=from;n<=to;n++){
  errs=[]
  const id='P'+String(n).padStart(2,'0')
  await p.goto(base+'#'+id)
  await p.waitForTimeout(180)
  const txt=await p.locator('main').innerText().catch(()=>'')
  const bad=txt.includes('此页面尚在设计中')
  if(errs.length||bad||txt.trim().length<30) console.log(id,'FAIL',bad?'placeholder':'',errs.slice(0,3))
  else console.log(id,'ok',txt.split('\n')[0].slice(0,28))
  if(shots) await p.screenshot({path:'shot-'+id+'.jpg',type:'jpeg',quality:80})
}
await b.close()
