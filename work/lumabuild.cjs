process.chdir(__dirname)
const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
const js=require('esbuild').buildSync({entryPoints:['lumaui.js'],bundle:true,minify:true,loader:{'.glb':'binary'},legalComments:'inline',write:false}).outputFiles[0].text
const font='node_modules/@fontsource-variable/manrope/'
const content=read('luma.html').replace('MANROPE',fs.readFileSync(font+'files/manrope-latin-wght-normal.woff2').toString('base64')).replace('LUMA_STYLE',()=>read('luma.css')).replace('LUMA_SCRIPT',()=>js.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('../outputs/Luma/Luma.html',content.replace('</style>',()=>read('glass.css')+'\n</style>')+'\n<!--\n'+read('node_modules/three/LICENSE')+read(font+'LICENSE')+'\n-->')
