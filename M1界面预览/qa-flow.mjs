import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:960}})
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())})
const base=pathToFileURL(process.cwd()+'/../M1全景交互版/index.html').href
const click=async(name)=>{const l=p.getByRole('button',{name}).first();await l.click();await p.waitForTimeout(120)}
const go=async id=>{await p.goto(base+'#'+id);await p.waitForTimeout(150)}
// flow 1: P11 -> check -> batch
await go('P11');await p.getByRole('checkbox').first().check();await click('AI 拆解');console.log('after AI拆解:',await p.locator('h1').innerText())
// P13 pick + 加入素材库
await go('P13');await p.getByRole('checkbox').first().check();await click('加入素材库');await p.waitForTimeout(100);console.log('toast:',await p.locator('.toast').innerText().catch(()=>''))
// P14 add basket -> 生成选题 -> P15
await go('P14');await click('加入组合');await click('生成选题');await p.waitForTimeout(200);console.log('P14->:',await p.locator('h1').innerText())
// P15 确认进入创作 -> P05
await click('确认进入创作');await p.waitForTimeout(200);console.log('P15->:',await p.locator('h1').innerText())
// P24 prompt
await go('P24');await click('全屏提词');console.log('focus:',await p.locator('.focus').count());await click('下一句');await click('退出提词');console.log('focus after:',await p.locator('.focus').count())
// P27 补齐 -> 定稿 -> P28
await go('P27');await click('补齐缺项（模拟补拍与封面）');await click('本人定稿');await p.waitForTimeout(300);console.log('P27->:',await p.locator('h1').innerText())
// P28 生成发布包
await click('生成发布包');console.log('toast:',await p.locator('.toast').innerText().catch(()=>''))
// P31 new task
await go('P06');await click('在这里创作');await go('P31');await click('新建任务');await p.locator('.modal textarea').fill('测试任务');await p.locator('.modal .main').click();await p.waitForTimeout(150);console.log('jobs:',await p.locator('.toast').innerText().catch(()=>''))
// P33 tab
await go('P33');await click('仅在线');console.log('P33 online:',await p.locator('main').innerText().then(t=>t.includes('托管')))
// mobile overflow all
const m=await b.newPage({viewport:{width:390,height:844}});let over=[]
for(let n=1;n<=44;n++){const id='P'+String(n).padStart(2,'0');await m.goto(base+'#'+id);await m.waitForTimeout(120);const [sw,cw]=await m.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);if(sw>cw+2)over.push(id+':'+sw+'/'+cw)}
console.log('overflow:',over.join(' ')||'none')
console.log('errors:',errs.length?errs.slice(0,5):'none')
await b.close()
