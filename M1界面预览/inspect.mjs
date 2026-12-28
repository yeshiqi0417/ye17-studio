import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:860,height:438}})
await p.goto(pathToFileURL(process.cwd()+'/package.json').href)
await p.setContent('<body style="background:#cbded6">'+Array.from({length:8},(_,i)=>'<img width=210 height=210 style="object-fit:contain" src="assets/'+i+'.png">').join(''))
await p.screenshot({path:'inspect.jpg'});await b.close()