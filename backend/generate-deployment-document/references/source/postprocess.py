"""Turn cells marked §kind§value by build.js into Word dropdown content controls (w:sdt + w:dropDownList)."""
import re, sys, zipfile, shutil, random
# Fixed choices for each kind. The generator must use exactly these.
CHOICES = {
    'status':     ('Status',       ['New', 'Updated', 'Removed']),
    'scriptType': ('Script type',  ['Schema', 'Seed Data', 'Data Fix']),
    'env':        ('Environments', ['Staging only', 'Production only', 'Staging and Production']),
    'owner':      ('Owner',        ['Integration', 'DBA', 'SRE', 'Operation']),
    'apiAction':  ('Action',       ['New', 'Update']),
}
src = sys.argv[1]; tmp = src + '.tmp'
with zipfile.ZipFile(src) as z:
    items = {n: z.read(n) for n in z.namelist()}
xml = items['word/document.xml'].decode('utf-8')
count = 0
def wrap(m):
    global count
    run, kind, value = m.group(0), m.group(1), m.group(2)
    alias, choices = CHOICES[kind]
    if value not in choices:
        sys.exit(f'"{value}" is not a valid {kind} choice: {choices}')
    count += 1
    run = run.replace(f'§{kind}§{value}', value)
    li = ''.join(f'<w:listItem w:displayText="{c}" w:value="{c}"/>' for c in choices)
    # Child order matters for schema validity: alias, tag, id, then the list
    return (f'<w:sdt><w:sdtPr><w:alias w:val="{alias}"/><w:tag w:val="{kind}"/><w:id w:val="{random.randint(10**8, 2*10**9)}"/>'
            f'<w:dropDownList w:lastValue="{value}">{li}</w:dropDownList></w:sdtPr><w:sdtContent>{run}</w:sdtContent></w:sdt>')
xml = re.sub(r'<w:r>(?:(?!</w:r>).)*?<w:t[^>]*>§(\w+)§([^<]+)</w:t></w:r>', wrap, xml, flags=re.S)
if '§' in xml:
    sys.exit('unconverted § marker left in document.xml')
items['word/document.xml'] = xml.encode('utf-8')
with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as z:
    for n, b in items.items(): z.writestr(n, b)
shutil.move(tmp, src)
print(f'dropdowns: {count}')
