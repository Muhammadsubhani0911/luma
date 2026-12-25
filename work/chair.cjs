const {spawn}=require('child_process'),fs=require('fs'),readline=require('readline')
process.chdir(__dirname)
const m=spawn(process.execPath,['node_modules/sculta-3d/bin/sculta-mcp.mjs'],{stdio:['pipe','pipe','inherit']})
let id=0,wait={}
readline.createInterface({input:m.stdout}).on('line',l=>{let j=JSON.parse(l);wait[j.id]?.(j.result||j.error)})
function rpc(method,params){return new Promise(r=>{wait[++id]=r;m.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')})}
;(async()=>{
await rpc('initialize',{protocolVersion:'2024-11-05',capabilities:{},clientInfo:{name:'Seatline',version:'1'}})
m.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n')
const code=fs.readFileSync('chair.sculta','utf8')
let a=await rpc('tools/call',{name:'eval',arguments:{code,strict:true,scene:true,out:['chair.glb']}})
console.log(JSON.stringify(a).slice(0,700));m.stdin.end()
})()
