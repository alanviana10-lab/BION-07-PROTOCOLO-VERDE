#!/usr/bin/env python3
"""Gera o APK Android do BION-07 (WebView em tela cheia com o jogo embutido, offline).

Ferramentas (Ubuntu):  apt-get install aapt apksigner zipalign android-sdk-platform-23 dalvik-exchange
Uso:   BION_KS_PASS=<senha> python3 tools/build-android.py <keystore.jks>
Saída: dist/bion07-v<versão>.apk

A mesma keystore deve ser usada em todas as versões: o Android só instala uma
atualização por cima se ela tiver a mesma assinatura. Guarde-a fora do repositório.
"""
import os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AND = os.path.join(ROOT, 'android')
SDK_JAR = '/usr/lib/android-sdk/platforms/android-23/android.jar'
if len(sys.argv) < 2: raise SystemExit(__doc__)
KS = os.path.abspath(sys.argv[1]); PASS = os.environ.get('BION_KS_PASS')
if not PASS: raise SystemExit('Defina BION_KS_PASS com a senha da keystore')

html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
ver = re.search(r"version: 'v([\d.]+)'", html).group(1)
code = int(''.join(f'{int(x):02d}' for x in (ver.split('.') + ['0', '0'])[:3]))   # 2.1.0 -> 20100
if "const BION_PLATFORM = 'web';" not in html: raise SystemExit('Marcador de plataforma não encontrado')
html = html.replace("const BION_PLATFORM = 'web';", "const BION_PLATFORM = 'android';", 1).replace('<!--PLATFORM_SDK-->', '', 1)
html, n = re.subn(r'<!--PWA-->.*?<!--/PWA-->\n?', '', html, flags=re.S)
if n != 1: raise SystemExit('Bloco PWA não encontrado')

B = os.path.join(ROOT, 'dist', 'android-build')
shutil.rmtree(B, ignore_errors=True)
for d in ('assets', 'classes', 'gen'): os.makedirs(os.path.join(B, d))
open(os.path.join(B, 'assets', 'index.html'), 'w', encoding='utf-8').write(html)
run = lambda *a, **k: subprocess.run(list(a), check=True, **k)
unsigned, aligned = os.path.join(B, 'unsigned.apk'), os.path.join(B, 'aligned.apk')
out = os.path.join(ROOT, 'dist', f'bion07-v{ver}.apk')

run('aapt', 'package', '-f', '-m', '-J', os.path.join(B, 'gen'), '-M', os.path.join(AND, 'AndroidManifest.xml'),
    '-S', os.path.join(AND, 'res'), '-A', os.path.join(B, 'assets'), '-I', SDK_JAR, '-F', unsigned,
    '--min-sdk-version', '24', '--target-sdk-version', '34', '--version-code', str(code), '--version-name', ver)
srcs = [os.path.join(dp, f) for base in (os.path.join(AND, 'src'), os.path.join(B, 'gen')) for dp, _, fs in os.walk(base) for f in fs if f.endswith('.java')]
run('javac', '-nowarn', '-source', '8', '-target', '8', '-bootclasspath', SDK_JAR, '-d', os.path.join(B, 'classes'), *srcs)
run('dalvik-exchange', '--dex', '--output=' + os.path.join(B, 'classes.dex'), os.path.join(B, 'classes'))
run('aapt', 'add', unsigned, 'classes.dex', cwd=B)
run('zipalign', '-f', '-p', '4', unsigned, aligned)
run('apksigner', 'sign', '--ks', KS, '--ks-pass', 'env:BION_KS_PASS', '--out', out, aligned)
run('apksigner', 'verify', out)
if os.path.exists(out + '.idsig'): os.remove(out + '.idsig')
print('OK:', os.path.relpath(out, ROOT), f'({os.path.getsize(out) // 1024} KB) · versão {ver} ({code})')
