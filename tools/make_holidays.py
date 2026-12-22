"""한국 공휴일 표(2000~2050)를 index.html 에 넣을 짧은 문자열로 만든다.
python 패키지 holidays 의 KR 달력을 쓰고 이름만 달력에 맞게 줄인다."""
import json, re, sys
import holidays

Y0, Y1 = 2000, 2050
def norm(n):
    n = n.replace('신정연휴', '신정').replace('기독탄신일', '성탄절')
    m = re.match(r'(.+?) 대체 휴일$', n)
    if m:
        b = m.group(1).replace('설날 전날', '설날').replace('설날 다음날', '설날').replace('추석 전날', '추석').replace('추석 다음날', '추석')
        return f'대체공휴일({b})'
    n = re.sub(r'^(설날|추석) (전날|다음날)$', r'\1 연휴', n)
    return n
names, out = [], {}
for y in range(Y0, Y1 + 1):
    kr = holidays.KR(years=y, language='ko')
    parts = []
    for d, n in sorted(kr.items()):
        for one in n.split('; '):
            one = norm(one)
            if one not in names: names.append(one)
            parts.append(f'{d.month:02d}{d.day:02d}{names.index(one):02d}')
            break
    out[y] = ''.join(parts)
js = 'const HOL_NAMES = ' + json.dumps(names, ensure_ascii=False) + ';\nconst HOL_RAW = {\n' + ',\n'.join(f'  {y}:"{s}"' for y, s in out.items()) + '\n};\n'
open(sys.argv[1], 'w', encoding='utf-8').write(js)
print(len(js), names)
