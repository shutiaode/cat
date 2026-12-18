const fs = require('node:fs')
const path = require('node:path')
process.chdir(__dirname)
const esbuild = require('esbuild')
const offline = require('./upstream/offline.cjs')
async function assemble() {
  function asset(name, width, height) {
    const file = path.join('assets', name + '.png')
    const png = fs.readFileSync(file)
    if (png.length < 24 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
        png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
      throw new Error(file + ' 应为 ' + width + ' × ' + height + ' 像素的 PNG')
    }
    return png
  }
  const texture = asset('atlas', 1536, 1024)
  const body = asset('body', 1024, 1536)
  const cartoon = asset('cartoon', 1536, 1024)
  const shorthair = asset('shorthair', 1131, 1391)
  const ears = asset('ears', 1076, 1462)
  const license=fs.readFileSync('upstream/LICENSE','utf8')
  const result=await esbuild.build({bundle:true,format:'iife',target:'safari16',entryPoints:['pet.ts'],
    minify:true,plugins:[offline],write:false,legalComments:'inline'})
  const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  const html = `<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'">
<title>薯条敲键盘</title><!-- KuroCat · ${license} -->
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;background:transparent;overflow:hidden;-webkit-user-select:none;user-select:none}canvas{width:100%;height:100%;display:block}</style></head><body>
<canvas aria-label="薯条敲键盘"></canvas>
<img hidden id="ears" src="data:image/png;base64,${ears.toString('base64')}">
<img hidden id="shorthair" src="data:image/png;base64,${shorthair.toString('base64')}">
<img hidden id="toons" src="data:image/png;base64,${cartoon.toString('base64')}">
<img hidden id="bodyart" src="data:image/png;base64,${body.toString('base64')}">
<img hidden id="atlas" src="data:image/png;base64,${texture.toString('base64')}">
<script>${js}</script></body></html>`
  fs.mkdirSync('build',{recursive:true})
  fs.writeFileSync('build/index.html',html)
  console.log('KuroCat · '+texture.readUInt32BE(16)+' × '+texture.readUInt32BE(20)+' · '+Buffer.byteLength(html)+' bytes')
}
assemble().catch(e=>{console.error(e);process.exit(1)})
