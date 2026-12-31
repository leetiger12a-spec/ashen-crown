#!/usr/bin/env python3
"""270 Cloud test 로그에 글자로 남긴 화면 사진을 되돌림: tools/cloudpics.py <실행 번호> <폴더>"""
import base64, os, subprocess, sys
run, out = sys.argv[1], sys.argv[2]; R = 'repos/leetiger12a-spec/ashen-crown/actions'; os.makedirs(out, exist_ok=True)
gh = lambda *a: subprocess.run(['gh', 'api', *a], capture_output=True, text=True, check=True).stdout
job = gh(f'{R}/runs/{run}/jobs', '--jq', '.jobs[0].id').strip(); n = 0
for l in gh(f'{R}/jobs/{job}/logs').splitlines():
    p = l.split(' ')
    if len(p) == 4 and p[1] == 'PIC': open(os.path.join(out, os.path.basename(p[2])), 'wb').write(base64.b64decode(p[3])); n += 1
print(n, '장')
