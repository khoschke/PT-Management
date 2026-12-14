# Rebuilding the workbook's .docx masters

## Whole-workbook rebuild (13 Dec 2026)

Applies the settled amendments (`docs/workbook-amendments.md`) to every master
in place, "amended only": sections an amendment touched take the portal
wording in the master's style, everything else keeps the master's own text.

- `rebuild_specs.py`: `SPECS[1..10]`, the edits per part. Ops: `R` (replace
  text inside runs), `AFTER`/`BEFORE` (insert paragraphs cloned from a template
  paragraph; `**bold**` and a leading `- ` for bullets), `ACT` (clone an
  activity with its answer lines), `NOTE` (clone a manager note box). Prefix an
  anchor with `M:` or `W:` to apply it to the Cheat Sheet or Workbook only.
- `rebuild.py KIND DOCUMENT_XML`: KIND is `W`, `M`, `FullW` or `FullM`. A
  per-part file takes its part number from its directory name (`W08`). Full
  masters scope each part's edits by its "Part N" title paragraph and skip
  Part 7, which is transplanted instead.
- `transplant.py FULL_XML PART_XML N`: swaps Part N's body in a Full master
  for the rebuilt per-part body (used for Part 7, whose per-part masters
  already carried the 18 Nov changes the Full masters lacked).

Steps: download every master, unzip, `merge_runs.py`, run `rebuild.py`, zip
with `zip -XrDy`, `validate.py --original`, then check: text diff of each Full
master against its concatenated rebuilt parts (should be empty), no "Mel" in
Parts 6 and 8, no em dashes, and render to look at the changed pages. The
Full PDF comes from `soffice`; the `.md` from
`pandoc -t markdown --markdown-headings=setext`. Upload beside the originals
with "(rebuilt DATE)" in the name; Karl swaps them in.

## Part 7 per-part rebuild (18 Nov 2026)

Used on 18 Nov 2026 to apply the Part 7 amendments to the per-part masters in
Drive. The Drive connector can't overwrite a file, so the flow is: download the
current master, rebuild it here, upload the result as a new file beside the
original, and Karl swaps it in.

- `part7_content.py`: Part 7's content as blocks. `KEEP` copies unchanged
  sections straight from the original (by top-level element index), so
  untouched sections keep the master's own fuller wording and formatting.
  Everything else is written in the master's styles (Calibri, `•` bullets with
  a bold lead-in, yellow manager notes, blue worked examples, grey tables).
- `build.py MODE ORIGINAL_DOCUMENT_XML OUT_XML [TRAINER_DOCUMENT_XML]`:
  - `manager` builds the PT Manager Cheat Sheet.
  - `trainer` builds the PT Workbook from the same content: no manager notes or
    worked examples, "PT Workbook" as the subtitle, and the trainer original's
    answer-line counts (pass its `document.xml` as the fourth argument).
- The `KEEP` indices are positions in the **Cheat Sheet** original
  (`Part 7 - PT Manager Cheat Sheet.docx`, 8 Sep 2026). Run `split.py` over a
  different original and the indices will not match.

Steps: unzip the original, run the docx skill's `merge_runs.py` over it, run
`build.py`, drop the output in as `word/document.xml`, zip, validate with the
docx skill's `validate.py --original`, render to PDF and look at it, then
upload.
