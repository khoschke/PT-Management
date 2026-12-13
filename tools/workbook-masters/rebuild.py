# Apply text-anchored amendments to a workbook master's word/document.xml.
#
# Used for the whole-workbook rebuild of 13 Dec 2026 (see README.md). Unlike
# build.py, which regenerates a part from content blocks, this edits the
# master in place: every untouched paragraph keeps the master's own wording
# and formatting, and new paragraphs are cloned from a nearby paragraph so
# they pick up its exact style.
#
#   python3 rebuild.py KIND DOCUMENT_XML
#
# KIND is W (PT Workbook), M (PT Manager Cheat Sheet), FullW or FullM. A Full
# master holds all ten parts; each part's edits are scoped to that part's
# range, found by its "Part N" title paragraph.
import re, sys, os
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'split.py')).read())
SPECS = {}
exec(open(os.path.join(HERE, 'rebuild_specs.py')).read(), {'SPECS': SPECS})


def curly(t):
    return t.replace("'", '’')


def text(el):
    return ''.join(re.findall(r'<w:t(?:\s[^>]*)?>([^<]*)</w:t>', el)).replace('&amp;', '&')


def find(els, lo, hi, anchor, what):
    hits = [i for i in range(lo, hi) if anchor in text(els[i])]
    if len(hits) != 1:
        raise SystemExit(f'{what}: anchor {anchor!r} matched {len(hits)} elements')
    return hits[0]


def clone(template, md):
    """A new paragraph with the template's pPr and first run's rPr, **bold** allowed."""
    ppr = re.search(r'<w:pPr>.*?</w:pPr>', template)
    ppr = ppr.group(0) if ppr else ''
    if md.startswith('- '):  # a real list bullet, in the master's ListBullet style
        md = md[2:]
        ppr = '<w:pPr><w:pStyle w:val="ListBullet"/><w:spacing w:after="40"/></w:pPr>'
    rpr = re.search(r'<w:rPr>.*?</w:rPr>', template.split('</w:pPr>')[-1])
    rpr = rpr.group(0) if rpr else '<w:rPr></w:rPr>'
    plain = re.sub(r'<w:b(?: w:val="[^"]*")?/>', '', rpr)
    reg = plain.replace('<w:rPr>', '<w:rPr><w:b w:val="0"/>', 1) if '<w:b' in rpr else plain
    bold = plain.replace('<w:rPr>', '<w:rPr><w:b/>', 1)
    # keep rFonts first, as the schema orders it
    def order(r):
        m = re.search(r'<w:rFonts[^>]*/>', r)
        if m:
            r = r.replace(m.group(0), '', 1).replace('<w:rPr>', '<w:rPr>' + m.group(0), 1)
        return r
    reg, bold = order(reg), order(bold)
    runs = ''
    for part in re.split(r'(\*\*[^*]+\*\*)', curly(md)):
        if not part:
            continue
        b = part.startswith('**')
        t = escape(part[2:-2] if b else part)
        sp = ' xml:space="preserve"' if t != t.strip() or '  ' in t else ''
        runs += f'<w:r>{bold if b else reg}<w:t{sp}>{t}</w:t></w:r>'
    return f'<w:p>{ppr}{runs}</w:p>'


def apply(kind, path):
    x = open(path).read()
    pre, els, post = split(x)
    full = kind.startswith('Full')
    mode = kind[-1]  # W or M
    starts = {}
    for i, e in enumerate(els):
        m = re.fullmatch(r'Part (\d+)', text(e).strip())
        if m and int(m.group(1)) not in starts:
            starts[int(m.group(1))] = i
    if full:
        # Part 7 is transplanted whole from its rebuilt per-part master (transplant.py)
        parts = [k for k in sorted(SPECS) if k != 7]
    else:
        n = int(re.search(r'(\d+)$', os.path.basename(os.path.dirname(os.path.dirname(path)))).group(1))
        parts = [n]
    log = []
    for n in parts:
        if full:
            order = sorted(starts)
            lo = starts[n]
            later = [starts[k] for k in order if k > n]
            hi = later[0] if later else len(els) - 1
        else:
            lo, hi = 0, len(els) - 1
        for op in SPECS.get(n, []):
            kind_op, only = op[0], None
            if kind_op.startswith('M:'):
                only, kind_op = 'M', kind_op[2:]
            if kind_op.startswith('W:'):
                only, kind_op = 'W', kind_op[2:]
            if only and only != mode:
                continue
            what = f'Part {n} {kind_op}'
            if kind_op == 'R':
                old, new = curly(op[1]), curly(op[2])
                want = op[3] if len(op) > 3 else None
                old_x, new_x = escape(old), escape(new)
                count = 0
                for i in range(lo, hi):
                    c = els[i].count(old_x)
                    if c:
                        els[i] = els[i].replace(old_x, new_x)
                        count += c
                if count == 0 or (want is not None and count != want):
                    raise SystemExit(f'{what}: {old!r} replaced {count} times')
                log.append(f'{what} x{count}: {old[:50]}')
            elif kind_op in ('AFTER', 'BEFORE'):
                anchor, tmpl_anchor, paras = op[1], op[2], op[3]
                at = find(els, lo, hi, curly(anchor), what)
                tmpl = els[find(els, lo, hi, curly(tmpl_anchor), what + ' template')]
                new = [clone(tmpl, p) for p in paras]
                pos = at + 1 if kind_op == 'AFTER' else at
                els[pos:pos] = new
                hi += len(new)
                log.append(f'{what} +{len(new)}: {anchor[:40]}')
            elif kind_op in ('ACT', 'NOTE'):
                # ('ACT', 'before'|'after', anchor, template_anchor, prompt): clone an
                # activity prompt with its answer lines. ('NOTE', ..., text): clone a
                # manager note or worked example box with its spacer.
                where, anchor, tmpl_anchor, new_text = op[1], curly(op[2]), curly(op[3]), curly(op[4])
                at = find(els, lo, hi, anchor, what)
                t = find(els, lo, hi, tmpl_anchor, what + ' template')
                k = t + 1
                if kind_op == 'ACT':
                    while k < len(els) and text(els[k]).startswith('____'):
                        k += 1
                    first = re.search(r'<w:t(?:\s[^>]*)?>([^<]*)</w:t>', els[t]).group(1)
                    prefix = re.match(r'[^A-Za-z]*', first).group(0)
                    head = els[t].replace('>' + first + '<', '>' + prefix + escape(new_text) + '<', 1)
                else:
                    if k < len(els) and text(els[k]).strip() == '' and els[k].startswith('<w:p'):
                        k += 1
                    ts = re.findall(r'<w:t(?:\s[^>]*)?>[^<]*</w:t>', els[t])
                    body_t = ts[-1]
                    head = els[t].replace(body_t, re.sub(r'>[^<]*<', '>' + escape(new_text) + '<', body_t), 1)
                block = [head] + els[t + 1:k]
                if where == 'after':
                    pos = at + 1
                    while pos < hi and text(els[pos]).startswith('____'):
                        pos += 1
                else:
                    pos = at
                els[pos:pos] = block
                hi += len(block)
                log.append(f'{what} +{len(block)} ({where} {anchor[:30]})')
            else:
                raise SystemExit('unknown op ' + kind_op)
    open(path, 'w').write(pre + ''.join(els) + post)
    return log


if __name__ == '__main__':
    for line in apply(sys.argv[1], sys.argv[2]):
        print(line)
