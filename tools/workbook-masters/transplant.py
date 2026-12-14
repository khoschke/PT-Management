# Replace a part's body in a Full master with the body of its rebuilt per-part master.
#   python3 transplant.py FULL_DOCUMENT_XML PART_DOCUMENT_XML N
# The per-part file's logo paragraph and sectPr are left out; the Full master's
# own page break and logo before the next part are kept.
import re, sys, os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'split.py')).read())
def text(e): return ''.join(re.findall(r'<w:t(?:\s[^>]*)?>([^<]*)</w:t>', e))
full, part, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
fpre, fels, fpost = split(open(full).read())
_, pels, _ = split(open(part).read())
starts = {int(m.group(1)): i for i, e in enumerate(fels) for m in [re.fullmatch(r'Part (\d+)', text(e).strip())] if m}
lo, nxt = starts[n], starts[n + 1]
hi = nxt - 2  # the page break and the next part's logo stay
assert 'w:type="page"' in fels[hi] and 'w:drawing' in fels[hi + 1], 'unexpected part boundary'
p0 = [i for i, e in enumerate(pels) if text(e).strip() == f'Part {n}'][0]
body = pels[p0:-1]
assert 'r:embed' not in ''.join(body) and 'r:id' not in ''.join(body), 'part body has relationships'
fels[lo:hi] = body
open(full, 'w').write(fpre + ''.join(fels) + fpost)
print(f'Part {n}: {hi - lo} elements replaced with {len(body)}')
