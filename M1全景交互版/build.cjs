const fs=require("fs"),path=require("path"),dep=path.resolve('../M1界面预览/node_modules'),es=require(path.join(dep,'esbuild')),meta=require('./pages.json')
const read=p=>fs.readFileSync(p,'utf8'),id=n=>'P'+String(n).padStart(2,'0');
let done=[],body=''
for(let i=1;i<=45;i++){
 const file='pages/'+id(i)+'.jsx'
 if(!fs.existsSync(file))continue
 const src=read(file)
 es.transformSync('function Page(){'+src+'}',{loader:"jsx",sourcefile:file})
 done.push(i)
 body+='\nviews['+i+']=function '+id(i)+'(){\n'+src+'\n};\n'
}
const src=read('shell.jsx').replace('/* VIEWS */',()=>body)
const result=es.buildSync({stdin:{contents:src,resolveDir:__dirname,sourcefile:'shell.jsx',loader:'jsx'},bundle:true,write:false,nodePaths:[dep],define:{'process.env.NODE_ENV':'"production"'},minify:true,target:'chrome108'})
fs.writeFileSync('prototype.next',result.outputFiles[0].contents)
fs.renameSync('prototype.next','prototype.js')
const lines=meta.slice(1).map(([name,phase,ops],i)=>'- ['+(done.includes(i+1)?'x':' ')+'] ['+id(i+1)+' '+name+'](index.html#'+id(i+1)+')　'+phase+'　'+ops)
fs.writeFileSync('逐页进度.md','# V2 交互设计 · 已保存 '+done.length+' / 45\n\n双击 index.html 打开。顶部「页面地图」可跳转，Ctrl+K 可以搜索。页面默认使用虚构示例，刷新后操作重置；经「打开真实工作台.cmd」启动的服务打开时，P04/P05/P07/P14/P20/P22/P27/P28/P31/P32 接入本机真实数据，其余页面仍为虚构示例。未接入真实账号、平台上传或支付。\n\n每页设计保存在 pages 目录，公共框架在 shell.jsx 和 ui.css，真实页面组件在 realWork.jsx / realLibrary.jsx / realStatus.jsx。修改后在本目录运行 node build.cjs，复用同级 M1界面预览的依赖。勾选表示该页已保存并编译，并非业务验收通过。\n\n'+lines.join('\n')+'\n')
console.log(done.length+'/45 已写入')
