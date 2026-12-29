# Change single columns of rows X('ar', 'en', 'sv', 'de', 'fr', 'es'); in a language table.  ~ in a new text = no-break space.
import re, sys, io
COL = {'en': 1, 'sv': 2, 'de': 3, 'fr': 4, 'es': 5}
def load(p): return io.open(p, encoding='utf-8').read()
def rowre(ar): return re.compile(r"^X\('" + re.escape(ar) + r"', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\);[^\n]*$", re.M)
def apply(path, edits, renames=(), adds=()):
    s = load(path); n = 0
    for old, new in renames:
        a = "X('" + old + "', "; assert s.count(a) == 1, ('rename', old, s.count(a)); s = s.replace(a, "X('" + new + "', "); n += 1
    for ar, cols in edits:
        r = rowre(ar); m = r.findall(s); assert len(m) == 1, ('row', ar, len(m))
        mm = r.search(s); vals = list(mm.groups())
        for k, v in cols.items():
            v = v.replace('~', u'\u00a0'); assert "'" not in v, v
            assert vals[COL[k] - 1] != v, ('no change', ar, k)
            vals[COL[k] - 1] = v
        line = "X('" + ar + "', " + ', '.join("'" + v + "'" for v in vals) + ');'
        s = s[:mm.start()] + line + s[mm.end():]; n += 1
    for after, line in adds:
        line = line.replace('~', u'\u00a0')
        r = rowre(after); mm = r.search(s); assert mm and len(r.findall(s)) == 1, ('after', after)
        s = s[:mm.end()] + '\n' + line + s[mm.end():]; n += 1
    io.open(path, 'w', encoding='utf-8').write(s); return n
