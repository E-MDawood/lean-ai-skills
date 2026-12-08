"""Word dropdown fields (content controls) for the deployment document, with python-docx.

Every fixed-choice cell in the document is a dropdown, so whoever edits the file
picks a value instead of typing it. Copy this into the generator script, or import it.

    from dropdowns import add_dropdown
    cell = table.cell(1, 3)
    add_dropdown(cell.paragraphs[0], 'env', 'Production only')
"""
import random
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, RGBColor

# kind: (title shown in Word, allowed values). Use exactly these values.
CHOICES = {
    'status':     ('Status',       ['New', 'Updated', 'Removed']),                               # sections 03, 04
    'scriptType': ('Script type',  ['Schema', 'Seed Data', 'Data Fix']),                         # section 05 Type
    'env':        ('Environments', ['Staging only', 'Production only', 'Staging and Production']),  # sections 05, 09
    'owner':      ('Owner',        ['Integration', 'DBA', 'SRE', 'Operation']),                  # sections 07, 08
    'apiAction':  ('Action',       ['New', 'Update']),                                           # section 09
}

NAVY = RGBColor(0x11, 0x1C, 0x4E)


def add_dropdown(paragraph, kind, value, bold=False, size_pt=9):
    """Append a dropdown showing `value` to `paragraph`. All choices share one neutral style
    (navy text, no cell fill), because Word does not restyle the cell when the choice changes."""
    alias, choices = CHOICES[kind]
    if value not in choices:
        raise ValueError(f'{value!r} is not a valid {kind} choice: {choices}')

    sdt = OxmlElement('w:sdt')
    pr = OxmlElement('w:sdtPr')
    # Child order matters for a valid file: alias, tag, id, then the list.
    for tag, val in (('w:alias', alias), ('w:tag', kind), ('w:id', str(random.randint(10**8, 2 * 10**9)))):
        el = OxmlElement(tag)
        el.set(qn('w:val'), val)
        pr.append(el)
    dd = OxmlElement('w:dropDownList')
    dd.set(qn('w:lastValue'), value)
    for c in choices:
        li = OxmlElement('w:listItem')
        li.set(qn('w:displayText'), c)
        li.set(qn('w:value'), c)
        dd.append(li)
    pr.append(dd)
    sdt.append(pr)

    content = OxmlElement('w:sdtContent')
    run = paragraph.add_run(value)          # styled with python-docx, then moved inside the control
    run.bold = bold
    run.font.size = Pt(size_pt)
    run.font.name = 'Arial'
    run.font.color.rgb = NAVY
    content.append(run._r)                  # moves the run out of the paragraph
    sdt.append(content)
    paragraph._p.append(sdt)
    return sdt
