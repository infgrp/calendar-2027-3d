"""한국 공휴일 표(2000~2050)를 holidays.js 로 만든다 (index.html·widget.html 이 함께 쓴다).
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
js = 'export const HOL_NAMES = ' + json.dumps(names, ensure_ascii=False) + ';\nexport const HOL_RAW = {\n' + ',\n'.join(f'  {y}:"{s}"' for y, s in out.items()) + '\n};\n'
HEAD = "// 한국 공휴일 2000~2050 (tools/make_holidays.py 가 만든다. 손으로 고치지 말 것)\n// 한 해 = 'MMDD' + 이름 번호 두 자리를 이어 붙인 문자열\n"
TAIL = "\n// y 년의 { 공휴일: {날짜: 이름}, 기념일: {날짜: 이름} }\nexport function holidaysOf(y) {\n  const hol = {}, raw = HOL_RAW[y] || '';\n  for (let i = 0; i + 6 <= raw.length; i += 6) hol[`${y}-${raw.slice(i, i + 2)}-${raw.slice(i + 2, i + 4)}`] = HOL_NAMES[+raw.slice(i + 4, i + 6)];\n  const mem = { [`${y}-05-08`]: '어버이날', [`${y}-05-15`]: '스승의 날' };\n  if (!hol[`${y}-07-17`]) mem[`${y}-07-17`] = '제헌절';\n  return { hol, mem };\n}\n"
out_path = sys.argv[1] if len(sys.argv) > 1 else 'holidays.js'
open(out_path, 'w', encoding='utf-8').write(HEAD + js + TAIL)
print(len(js), names)
