"""명도재 토정비결 — 2027년 정미년. 표준 라이브러리 + 동봉된 한국 음력 변환기."""
import sys
from pathlib import Path
import os
import datetime as dt
import json
import base64
import tempfile

ROOT = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parent))
sys.path.insert(0, str(ROOT))
from korean_lunar_calendar import KoreanLunarCalendar
from readings import build_readings

YEAR = 2027
STEMS, BRANCHES = '갑을병정무기경신임계', '자축인묘진사오미신유술해'

def number(pair, branch_values):
    return 9 - STEMS.index(pair[0]) % 5 + branch_values[BRANCHES.index(pair[1])]

def rem(n, divisor):
    return n % divisor or divisor

def almanac():
    k = KoreanLunarCalendar()
    # Each consecutive row gives the beginning of a Korean lunar month.
    months = []
    for year in range(1899, YEAR+2):
        for month in range(1, 13):
            for leap in (False, True):
                if not k.setLunarDate(year, month, 1, leap) or k.isIntercalation != leap:
                    continue
                d = dt.date(k.solarYear, k.solarMonth, k.solarDay)
                months.append([year, month, int(leap), (d-dt.date(1970,1,1)).days])
    for i,row in enumerate(months[:-1]):
        length = months[i+1][3] - row[3]
        assert length in (29,30)
        row.append(length)
    target = []
    for y,m,leap,_,days in months[:-1]:
        if y != YEAR or leap:
            continue
        daily = []
        for day in range(1,days+1):
            if not k.setLunarDate(y,m,day,False):
                raise ValueError((y,m,day))
            yg,mg,dg = k.getGapJaString().split()[:3]
            t = number(yg, [11,13,10,10,13,9,9,13,12,12,13,11])
            w = number(mg, [9,8,7,6,5,4]*2)
            j = number(dg, [9,11,8,8,11,7,7,11,10,10,11,9])
            daily.append([dg[:2],j,rem(day+j,3)])
        target.append([mg[:2],w,rem(days+w,6),daily])
    assert t == 19 and len(target) == 12
    upper = {y:[YEAR-y+1,rem(YEAR-y+1+t,8)] for y in range(1899,YEAR+1)}
    return {'months':months[:-1], 'upper':upper, 'target':target, 'taese':t}

def render():
    data = almanac()
    data.update(build_readings())
    html=(ROOT/'screen.html').read_text(encoding='utf8')
    html=html.replace('/*DATA*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    html=html.replace('@@FONT@@',base64.b64encode((ROOT/'ink.woff').read_bytes()).decode())
    html=html.replace('@@ART@@',base64.b64encode((ROOT/'landscape.jpg').read_bytes()).decode())
    licenses='\n\n'.join(p.name+'\n'+p.read_text(encoding='utf8') for p in sorted(ROOT.glob('LICENSE*.txt')))
    return html.replace('@@LICENSES@@',licenses.replace('&','&amp;').replace('<','&lt;'))

def main():
    html = render()
    if '--export' in sys.argv:
        path = Path('Myeongdo2027.html').resolve()
        path.write_text(html,encoding='utf8')
        return
    # The only cached file is the blank offline application. No personal data enters Python.
    folder=Path(os.getenv('LOCALAPPDATA', str(Path.home()/'.cache')))/'Myeongdo'/'Tojeong2027'
    folder.mkdir(parents=True,exist_ok=True)
    path=folder/'index.html'
    with tempfile.NamedTemporaryFile(mode='w',encoding='utf8',dir=folder,delete=False) as tmp:
        tmp.write(html)
    os.replace(tmp.name,path)
    if os.name == 'nt':
        # Prefer a dedicated Edge window. A default browser is enough on other systems.
        import subprocess
        for key in ('ProgramFiles(x86)','ProgramFiles'):
            folder = os.environ.get(key)
            if not folder:
                continue
            edge = Path(folder)/'Microsoft'/'Edge'/'Application'/'msedge.exe'
            if edge.is_file():
                try:
                    subprocess.Popen([str(edge),'--app='+path.as_uri()],close_fds=True)
                    return
                except OSError:
                    pass
        os.startfile(str(path))
    else:
        import webbrowser
        webbrowser.open(path.as_uri())

if __name__ == '__main__':
    main()
