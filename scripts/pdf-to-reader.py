"""Převod PDF z MKP (volná díla) na JSON pro čtečku Knihy-maturita.
Výstup: { source, drama, sections: [{ title, paras: [str] }] }
Konvence v paras: "## X" = podnadpis (výstup, část básně).
"""
import collections, json, re, sys
import pymupdf

FIX = str.maketrans({'ţ': 'ž', 'Ţ': 'Ž', '―': '“', '\xad': '', '\u2011': '-'})
PAGENUM = re.compile(r'^\s*[–-]?\s*\d{1,3}\s*[–-]?\s*$')
SPEAKER = re.compile(r'^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ0-9 .,’\'-]{1,40}?(\s*\([^)]*\)?)?\s*[.:]')


def fam(f):
    return re.sub(r'[-,](Bold|Italic|BoldItalic|Roman|Regular).*$', '', f).replace(' ', '')


def get_lines(path, p0, p1):
    d = pymupdf.open(path)
    out = []
    for pn in range(p0, p1 + 1):
        page = d[pn]
        rows = []
        for b in page.get_text('dict')['blocks']:
            for l in b.get('lines', []):
                sp = [s for s in l['spans']]
                if not sp:
                    continue
                t = ''.join(s['text'] for s in sp).translate(FIX)
                vis = [s for s in sp if s['text'].strip()]
                bold = bool(vis) and all(('Bold' in s['font'] or s['flags'] & 16) for s in vis)
                rows.append(dict(p=pn, x=l['bbox'][0], x1=l['bbox'][2], y=l['bbox'][1], size=round(max(s['size'] for s in sp)),
                                 fam=fam(sp[0]['font']), bold=bold, first_bold=bool(vis) and ('Bold' in vis[0]['font'] or vis[0]['flags'] & 16), t=t.rstrip()))
        rows.sort(key=lambda r: (round(r['y']), r['x']))
        out.extend(rows)
    return out


DEHY = False

def join(a, b):
    if not a:
        return b.strip()
    b = b.strip()
    if re.search(r'[A-Za-zÀ-ž]-$', a):
        if DEHY and b[:1].islower() and not re.match(r'(li|liž|tě)\b', b):
            return a[:-1] + b
        return a + b
    return a.rstrip() + ' ' + b


def convert(cfg):
    global DEHY
    DEHY = cfg.get('dehy', False)
    L = get_lines(cfg['pdf'], cfg['p0'], cfg['p1'])
    body = cfg['body']
    L = [l for l in L if (l['fam'] == body or l['fam'] in cfg.get('fams', ())) and not PAGENUM.match(l['t'])]
    xs = sorted(l['x1'] for l in L if l['t'].strip())
    right = xs[int(len(xs) * 0.9)] if xs else 999
    sections = []
    cur = None
    para = None
    prev = None
    margin = cfg.get('margin', 43)
    lh = cfg.get('lh', 14)

    def flush():
        nonlocal para
        if para is not None and para.strip():
            cur['paras'].append(para.strip() if not cfg['verse'] else '\n'.join(x.strip() for x in para.split('\n')).strip())
        para = None

    notes = []

    def new_section(title):
        nonlocal cur
        flush()
        if cur is not None and notes:
            cur['paras'].extend('Pozn. ' + re.sub(r'^(\d+)\s+', r'\1: ', n) for n in notes)
            notes.clear()
        cur = {'title': title, 'paras': []}
        sections.append(cur)

    pending_title = None
    blank_at = None
    for l in L:
        t = l['t']
        s = t.strip()
        if cfg.get('stop') and re.match(cfg['stop'], s):
            break
        if not s:
            if cfg['verse']:
                blank_at = l['p']
            else:
                flush(); prev = None
            continue
        if cfg['verse'] and blank_at is not None:
            if blank_at == l['p']:
                flush(); prev = None
            blank_at = None
        kind = cfg['classify'](l, s)
        if kind == 'skip':
            continue
        if l['size'] <= cfg.get('bsize', 11) - 1.5 and kind == 'text':
            if notes and not re.match(r'^\d', s):
                notes[-1] += ' ' + s
            else:
                notes.append(s)
            continue
        if kind == 'section':
            # spojit víceřádkový nadpis
            if cur is not None and not cur['paras'] and para is None and prev == 'section':
                cur['title'] += ' ' + s
            else:
                new_section(s)
            prev = 'section'; continue
        if kind == 'sub':
            flush()
            if cur is None:
                new_section('')
            cur['paras'].append('## ' + s)
            prev = 'sub'; continue
        if cur is None:
            new_section(cfg.get('title0', ''))
        gap = (l['y'] - prev['y']) if isinstance(prev, dict) and prev['p'] == l['p'] else 0
        if cfg['verse']:
            if para is not None and (gap > lh * 1.45 or s == '*'):
                flush()
            if s == '*':
                cur['paras'].append('*'); prev = l; continue
            para = (para + '\n' + s) if para else s
        else:
            at_margin = l['x'] < margin + 6
            starts = at_margin and (l['first_bold'] or bool(SPEAKER.match(s)))
            prev_short = isinstance(prev, dict) and prev['x1'] < right - 28 and not (prev['p'] != l['p'] and s[:1].islower())
            if para is None:
                para = s
            elif starts or gap > lh * 1.3 or prev_short:
                flush(); para = s
            else:
                para = join(para, s)
        prev = l
    new_section('')
    return sections


def is_roman(s):
    return re.fullmatch(r'[IVX]+\.?', s) is not None


CFGS = {}

def kytice(l, s):
    if l['bold'] and s.upper() == s and not is_roman(s) and len(s) > 2:
        return 'section'
    if l['bold'] and (is_roman(s) or s == 'Úlomky'):
        return 'sub'
    return 'text'

U = '/mnt/user-data/uploads/'
CFGS['kytice'] = dict(pdf=U + '5b91ddfc-kytice.pdf', p0=4, p1=106, body='BookAntiqua', verse=True, classify=kytice,
                      source='Karel Jaromír Erben: Kytice. Text podle e-knihy Městské knihovny v Praze (volné dílo, není vázáno autorskými právy).')

def elegie(l, s):
    return 'section' if l['bold'] and is_roman(s) else 'text'
CFGS['tyrolske-elegie'] = dict(pdf=U + 'bc145cb9-tyrolske_elegie.pdf', p0=3, p1=13, body='BookAntiqua', verse=True, classify=elegie, stanza=4,
                               source='Karel Havlíček Borovský: Tyrolské elegie. Text podle e-knihy Městské knihovny v Praze (volné dílo).')

def lavra(l, s):
    return 'skip' if l['bold'] and s.startswith('Král Lávra') else 'text'
CFGS['kral-lavra'] = dict(pdf=U + '82203a81-kral_lavra.pdf', p0=3, p1=11, body='BookAntiqua', verse=True, classify=lavra, stanza=7,
                          source='Karel Havlíček Borovský: Král Lávra (podle vydání Volná myšlenka, 1925). Text podle e-knihy Městské knihovny v Praze (volné dílo).')

def cobuh(l, s):
    return 'skip' if l['bold'] and s.startswith('Co Bůh') else 'text'
CFGS['co-buh-clovek'] = dict(pdf=U + '7a6f049c-co_buh_clovek.pdf', p0=3, p1=23, body='BookAntiqua', verse=True, classify=cobuh, margin=78, lh=13, fams=('TimesNewRomanPSMT',),
                             source='Bedřich Bridel: Co Bůh? Člověk? Text podle e-knihy Městské knihovny v Praze (volné dílo).')

def lakomec(l, s):
    if l['bold'] and l['size'] >= 15:
        return 'section'
    if l['bold'] and (s.startswith('Výstup') or s == 'OSOBY:'):
        return 'section' if s == 'OSOBY:' else 'sub'
    return 'text'
CFGS['lakomec'] = dict(pdf=U + '153d2987-lakomec.pdf', p0=7, p1=88, body='BookAntiqua', verse=False, classify=lakomec,
                       source='Molière: Lakomec, přeložil Jaroslav Vrchlický (J. Otto, 1899). Text podle e-knihy Městské knihovny v Praze (volné dílo).')

def marysa(l, s):
    if l['bold'] and l['size'] >= 15:
        return 'section'
    if l['bold'] and s in ('OSOBY', 'POPIS OSOB'):
        return 'section'
    if l['bold'] and re.match(r'Výstup \d+\.?$', s):
        return 'sub'
    return 'text'
CFGS['marysa'] = dict(pdf=U + 'bfdc68d7-marysa.pdf', p0=3, p1=85, body='BookAntiqua', verse=False, classify=marysa,
                      source='Alois a Vilém Mrštíkové: Maryša. Text podle e-knihy Městské knihovny v Praze (volné dílo).')

def revizor(l, s):
    if l['size'] >= 17:
        return 'section'
    if l['bold'] and l['size'] >= 13:
        return 'sub'
    return 'text'
CFGS['revizor'] = dict(pdf=U + '26aa199c-revizor.pdf', p0=7, p1=158, body='Cambria', verse=False, classify=revizor, lh=14.5, dehy=True, bsize=12,
                       source='N. V. Gogol: Revizor, přeložil, upravil a předmluvu napsal Bohumil Mathesius. Text podle e-knihy Městské knihovny v Praze, 2023 (není vázáno autorskými právy).')

def capek(acts):
    def f(l, s):
        if s in acts:
            return 'section'
        if l['bold'] and l['p'] == 2:
            return 'skip'
        return 'text'
    return f
CFGS['r-u-r'] = dict(pdf=U + '82b7fbe5-rur.pdf', p0=2, p1=84, body='BookAntiqua', verse=False, margin=43,
                     classify=capek({'OSOBY', 'PŘEDEHRA', 'DĚJSTVÍ PRVNÍ', 'DĚJSTVÍ DRUHÉ', 'DĚJSTVÍ TŘETÍ'}), title0='',
                     source='Karel Čapek: R.U.R. (podle Spisů, sv. 7, Československý spisovatel 1994). E-kniha Městské knihovny v Praze; Karel Čapek zemřel 1938, dílo je volné.')
CFGS['matka'] = dict(pdf=U + '73150d33-matka.pdf', p0=2, p1=68, body='BookAntiqua', verse=False,
                     classify=capek({'OSOBY:', 'I.', 'II.', 'III.'}),
                     source='Karel Čapek: Matka (podle Spisů, sv. 7, Československý spisovatel 1994). E-kniha Městské knihovny v Praze; Karel Čapek zemřel 1938, dílo je volné.')

if __name__ == '__main__':
    outdir = sys.argv[1]
    for slug, cfg in CFGS.items():
        if len(sys.argv) > 2 and slug not in sys.argv[2:]:
            continue
        secs = convert(cfg)
        secs = [s for s in secs if s['paras']]
        if cfg['verse']:
            for s in secs:
                cnt = collections.Counter(p.count('\n') + 1 for p in s['paras'] if not p.startswith('##'))
                n = cfg.get('stanza') or (cnt.most_common(1)[0][0] if cnt else 0)
                if not n or cnt[n] < 0.5 * sum(cnt.values()) or n < 2:
                    continue
                out = []
                for p in s['paras']:
                    ls = p.split('\n')
                    if len(ls) > n and len(ls) % n == 0:
                        out += ['\n'.join(ls[i:i + n]) for i in range(0, len(ls), n)]
                    else:
                        out.append(p)
                s['paras'] = out
        # fix known source typo
        for s in secs:
            s['paras'] = [p.replace('kteií', 'kteří') for p in s['paras']]
        for s in secs:
            t = s['title'].replace('\xa0', ' ').strip().rstrip(':').strip()
            if slug == 'matka' and is_roman(t):
                t = 'Dějství ' + t
            s['title'] = t
            s['paras'] = [p.replace('\xa0', ' ') for p in s['paras']]
        data = {'source': cfg['source'], 'drama': not cfg['verse'], 'sections': secs}
        json.dump(data, open(f'{outdir}/{slug}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        words = sum(len(p.split()) for s in secs for p in s['paras'])
        print(slug, len(secs), 'sekcí', sum(len(s['paras']) for s in secs), 'odst.', words, 'slov |', [s['title'][:22] for s in secs][:14])
