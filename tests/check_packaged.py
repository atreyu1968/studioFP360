"""Smoke test of the actual candidate distributions, using only a temporary profile.
Run on a disposable CI runner, not on an existing teacher workstation.
"""
import argparse, hashlib, json, os, shutil, socket, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('artifact',type=Path)
parser.add_argument('kind',choices=['portable','setup','appimage','deb','dmg-x64','dmg-arm64'])
parser.add_argument('--version',required=True)
args=parser.parse_args()
artifact=args.artifact.resolve()
# download-artifact preserves the dist/ directory when paths share a root.
files=list(artifact.rglob('SHA256SUMS.txt'))
assert len(files)==1,files
manifest=files[0]
for line in manifest.read_text(encoding='utf-8').splitlines():
    digest,name=line.split('  ',1)
    f=manifest.parent/name
    with f.open('rb') as stream:
        assert hashlib.file_digest(stream,'sha256').hexdigest()==digest,name
patterns={'portable':'*-portable.exe','setup':'*-setup.exe','appimage':'*.AppImage','deb':'*.deb','dmg-x64':'*-macos-x64.dmg','dmg-arm64':'*-macos-arm64.dmg'}
matches=list(manifest.parent.glob(patterns[args.kind]))
assert len(matches)==1,matches
source=matches[0]
assert args.version in source.name, f'Versión inesperada: {source.name}; se esperaba {args.version}'
print(f'Paquete sometido a prueba: {source.name}',flush=True)
with tempfile.TemporaryDirectory(prefix='studio-packaged-',ignore_cleanup_errors=True) as tmp:
    root=Path(tmp)
    profile=root/'profile'
    profile.mkdir()
    if args.kind=='portable':
        exe=root/source.name
        shutil.copy2(source,exe)
    elif args.kind=='setup':
        install=root/'installed'
        subprocess.run([str(source),'/S','/D='+str(install)],check=True,timeout=180)
        matches=list(install.glob('AulaFP360 Studio.exe'))
        assert len(matches)==1,list(install.iterdir())
        exe=matches[0]
    elif args.kind=='appimage':
        image=root/'studio.AppImage'
        shutil.copy2(source,image)
        image.chmod(0o755)
        subprocess.run([str(image),'--appimage-extract'],cwd=root,check=True,timeout=180,stdout=subprocess.DEVNULL)
        exe=root/'squashfs-root'/'AppRun'
    elif args.kind.startswith('dmg-'):
        mount=root/'mount'
        mount.mkdir()
        subprocess.run(['hdiutil','attach',str(source),'-readonly','-nobrowse','-mountpoint',str(mount)],check=True,timeout=120)
        try:
            apps=list(mount.glob('*.app'))
            assert len(apps)==1,apps
            dest=root/apps[0].name
            subprocess.run(['ditto',str(apps[0]),str(dest)],check=True,timeout=120)
        finally:
            subprocess.run(['hdiutil','detach',str(mount)],check=True,timeout=60)
        import plistlib
        with (dest/'Contents'/'Info.plist').open('rb') as stream:
            name=plistlib.load(stream)['CFBundleExecutable']
        exe=dest/'Contents'/'MacOS'/name
        arch=subprocess.check_output(['lipo','-archs',str(exe)],text=True).split()
        assert ('x86_64' if args.kind=='dmg-x64' else 'arm64') in arch,arch
    else:
        install=root/'deb'
        subprocess.run(['dpkg-deb','-x',str(source),str(install)],check=True,timeout=180)
        matches=list(install.glob('opt/*/aulafp360-studio'))
        if not matches:
            matches=[p for p in (install/'opt').glob('*/*') if p.is_file() and p.name.lower() in ('aulafp360 studio','aulafp360-studio')]
        assert len(matches)==1,matches
        exe=matches[0]
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=sock.getsockname()[1]
    command=[str(exe),f'--user-data-dir={profile}',f'--remote-debugging-port={port}','--remote-debugging-address=127.0.0.1']
    if sys.platform.startswith('linux'):
        command+=['--no-sandbox']
    env=os.environ.copy()
    env.pop('PORTABLE_EXECUTABLE_DIR',None)
    env.pop('ELECTRON_RUN_AS_NODE',None)
    log=root/'electron.log'
    with log.open('wb') as stream:
        proc=subprocess.Popen(command,env=env,stdout=stream,stderr=subprocess.STDOUT,cwd=root)
    browser=None
    try:
        with sync_playwright() as pw:
            for i in range(60):
                try:
                    browser=pw.chromium.connect_over_cdp(f'http://127.0.0.1:{port}',timeout=1500)
                    break
                except Exception:
                    if proc.poll() is not None:
                        raise RuntimeError(f'El proceso terminó: {proc.returncode}')
                    time.sleep(1)
            assert browser is not None,'No se pudo conectar al ejecutable empaquetado'
            # Electron may create an about:blank target before CDP attaches,
            # then navigate the SAME target. Waiting for a new page event loses it.
            deadline=time.monotonic()+90
            page=None
            urls=set()
            while time.monotonic()<deadline and page is None:
                for context in browser.contexts:
                    for candidate in context.pages:
                        urls.add(candidate.url)
                        try:
                            if candidate.evaluate("typeof desktopReady!=='undefined' && desktopReady===true && !!window.studioDesktop"):
                                page=candidate
                                break
                        except Exception:
                            pass
                    if page is not None:
                        break
                if page is None:
                    # Playwright's own wait pumps protocol events.
                    if browser.contexts and browser.contexts[0].pages:
                        browser.contexts[0].pages[0].wait_for_timeout(500)
                    else:
                        time.sleep(.5)
                        try:
                            cdp=browser.new_browser_cdp_session()
                            urls.update(t.get('url','') for t in cdp.send('Target.getTargets')['targetInfos'])
                            cdp.detach()
                        except Exception:
                            pass
            assert page is not None, f'No se encontró Studio listo. URLs observadas: {sorted(urls)}'
            mode='portable' if args.kind=='portable' else 'local'
            assert page.evaluate('window.studioDesktop.workspaceMode()')==mode
            assert page.evaluate('typeof require')=='undefined'
            page.evaluate("loadDemo();DB.project.title='Binario candidato prueba 1';persist()")
            data=root/'AulaFP360-datos' if mode=='portable' else profile
            file=data/'workspace.json'
            def saved(title):
                for i in range(100):
                    try:
                        if json.loads(file.read_text(encoding='utf-8'))['project']['title']==title:
                            return
                    except (OSError,ValueError,KeyError):
                        pass
                    time.sleep(.15)
                raise AssertionError('No se guardó '+title)
            saved('Binario candidato prueba 1')
            page.evaluate("DB.project.title='Binario candidato prueba 2';persist()")
            saved('Binario candidato prueba 2')
            assert json.loads((data/'workspace.json.bak').read_text(encoding='utf-8'))['project']['title']=='Binario candidato prueba 1'
            page.reload()
            page.wait_for_function("typeof desktopReady!=='undefined' && desktopReady===true",timeout=30000)
            assert page.evaluate('DB.project.title')=='Binario candidato prueba 2'
            if mode=='portable':
                assert not (profile/'workspace.json').exists()
            # CDP screenshot of the actual packaged application.
            output=Path.cwd()/'packaged-evidence'
            output.mkdir(exist_ok=True)
            page.screenshot(path=str(output/(args.kind+'.png')))
            print(f'Binario {args.kind}: SHA256, arranque, IPC, guardado, copia y recarga: OK')
            browser.close()
    except Exception:
        print(log.read_text(encoding='utf-8',errors='replace')[-6000:])
        raise
    finally:
        if sys.platform=='win32':
            # Portable launcher can exit while the actual Electron child lives.
            # Only terminate processes whose command line contains this unique
            # temporary profile, not unrelated Electron processes on the runner.
            ps="$p=$env:STUDIO_TEST_PROFILE; Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Contains($p) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
            subprocess.run(['powershell','-NoProfile','-Command',ps],env={**os.environ,'STUDIO_TEST_PROFILE':str(profile)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=False,timeout=30)
        if proc.poll() is None:
            if sys.platform=='win32':
                subprocess.run(['taskkill','/PID',str(proc.pid),'/T','/F'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=False)
            else:
                proc.terminate()
            try: proc.wait(timeout=15)
            except subprocess.TimeoutExpired: proc.kill();proc.wait()
