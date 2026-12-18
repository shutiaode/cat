// Tauri runs this before compiling the Windows executable. Only the pet page is bundled.
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const root = path.resolve(__dirname, '..')
process.chdir(root)
const esbuild = require('esbuild')
execFileSync(process.execPath, ['build.cjs'], {stdio:'inherit'})
const src = fs.readFileSync('build/index.html','utf8')
const bridge = esbuild.buildSync({absWorkingDir:root, entryPoints:[path.join(__dirname,'desktop.ts')],minify:true,format:'iife',
  target:'chrome100',bundle:true,write:false,legalComments:'inline'}).outputFiles[0].text
const html = src.replace("connect-src 'none'", "connect-src ipc: http://ipc.localhost https://ipc.localhost")
  .replace('</body>', () => '<script>'+bridge.replace(/<\/script/gi,'<\\/script')+'</script></body>')
const out = 'KuroCat/shutiao-dist'
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'index.html'),html)
fs.copyFileSync('KuroCat/LICENSE',path.join(out,'KuroCat-MIT.txt'))
