# Rebuilding the reference document

These scripts build `../deployment-document-reference.docx`, the styled example the skill copies. The skill doesn't run them: it generates real documents with python-docx (see `SKILL.md`, Phase 5). Use them only when you change the reference's styling or content, so the reference is always rebuilt the same way.

Works on Windows, macOS and Linux. Needs Node.js 18+, Python 3, and LibreOffice for the PDF copy.

```
cd references/source
npm install
npm run build
```

`npm run build` runs two steps:

1. `node build.js` writes the `.docx`, with logos from `../assets/`.
2. `python3 postprocess.py ../deployment-document-reference.docx` turns the fixed-choice cells into Word dropdowns. On Windows, if `python3` isn't found, run `node build.js` and then `python postprocess.py ../deployment-document-reference.docx` yourself.

Then refresh the PDF copy from the `references/` folder:

```
soffice --headless --convert-to pdf deployment-document-reference.docx
```

On Windows, `soffice` is usually at `C:\Program Files\LibreOffice\program\soffice.exe`.

## Keep in step

- The dropdown lists in `postprocess.py` must match `../dropdowns.py`, which the skill uses for real documents.
- When you change the styling here, update the Styling section of `SKILL.md` to match.
