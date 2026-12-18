// Install the locally compiled Windows app for this user, never system-wide.
const path = require('node:path')
const fs = require('node:fs')
const {execFileSync,spawn} = require('node:child_process')
const root = path.resolve(__dirname, '..')
const exeName = 'ShutiaoCat.exe'
const license = 'KuroCat-MIT.txt'

function install() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) throw new Error('请在 Windows 用户本机安装')
  const target = process.env.CARGO_TARGET_DIR
    ? path.resolve(root, 'KuroCat',process.env.CARGO_TARGET_DIR)
    : path.join(root,'KuroCat','src-tauri','target')
  const build = path.join(target, 'release', exeName)
  const dir = path.join(process.env.LOCALAPPDATA,'Programs','ShutiaoCat')
  const exe = path.join(dir,exeName)
  const notice = path.join(dir,license)
  if (!fs.existsSync(build)) throw new Error('没有找到本次构建的 '+build)
  const ps = path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  // Pass file names via the environment, never as executable PowerShell.
  // Some WSH versions route the shortcut filename through the system code page.
  // Save under an ASCII name, then use .NET's Unicode file API for the display name.
  const makeLink = `
    $ErrorActionPreference = 'Stop'
    $folder = [Environment]::GetFolderPath('Programs','Create')
    if (-not $folder) { throw 'Cannot locate Start Menu' }
    [System.IO.Directory]::CreateDirectory($folder) | Out-Null
    $link = Join-Path $folder $env:SHUTIAO_LINK
    if (Test-Path -LiteralPath $link) { throw 'Start Menu shortcut already exists' }
    $tmp = Join-Path $folder ('ShutiaoCat-' + [guid]::NewGuid().ToString('N') + '.lnk')
    try {
      $shell = New-Object -ComObject WScript.Shell
      $shortcut = $shell.CreateShortcut($tmp)
      $shortcut.TargetPath = $env:SHUTIAO_EXE
      $shortcut.WorkingDirectory = Split-Path -Parent $env:SHUTIAO_EXE
      $shortcut.Save()
      if ($shell.CreateShortcut($tmp).TargetPath -ne $env:SHUTIAO_EXE) { throw 'Shortcut points to the wrong executable' }
      [System.IO.File]::Move($tmp,$link)
    } finally {
      if ([System.IO.File]::Exists($tmp)) { [System.IO.File]::Delete($tmp) }
    }
  `
  if (fs.existsSync(exe) || fs.existsSync(notice)) {
    throw new Error('检测到已有文件，请先核对版本并保留原件。目录 '+dir)
  }
  fs.mkdirSync(dir,{recursive:true})
  fs.copyFileSync(build,exe,fs.constants.COPYFILE_EXCL)
  try {
    fs.copyFileSync(path.join(root,license),notice,fs.constants.COPYFILE_EXCL)
  } catch(e) {
    fs.unlinkSync(exe)
    throw e
  }
  console.log('已安装到 '+exe)
  try {
    execFileSync(ps,['-NoProfile','-NonInteractive','-Command',makeLink],{
      env:{...process.env,SHUTIAO_EXE:exe,SHUTIAO_LINK:'薯条敲键盘.lnk'},stdio:'inherit'
    })
  } catch(e) {
    throw new Error('程序已复制，开始菜单快捷方式未通过检查。请核对同名快捷方式，程序路径为 '+exe)
  }
  console.log('开始菜单快捷方式已核对：薯条敲键盘')
  if (!process.argv.includes('--no-launch')) {
    const child=spawn(exe,[],{cwd:dir,stdio:'ignore',detached:true})
    child.on('error',err=>{ console.error(err.message); process.exitCode=1 })
    child.unref()
  }
}
try { install() } catch(e) { console.error(e.message); process.exitCode=1 }
