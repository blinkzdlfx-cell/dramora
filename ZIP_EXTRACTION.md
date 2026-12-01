# Prototype ZIP extraction

This repository includes a safe, manually triggered ZIP extraction workflow for reviewing AI Studio prototypes.

## Upload a prototype

1. Add the ZIP archive to the repository at `uploads/latest.zip` (or another path).
2. Commit and push the ZIP to the default branch.
3. Open the repository's **Actions** tab.
4. Select **Extract prototype ZIP**.
5. Select **Run workflow**, keep or change the ZIP path, and run it.
6. Open the completed workflow run and download the `dramora-prototype-extracted` artifact.

The artifact contains the extracted source files plus `ZIP_CONTENTS.md` and `ZIP_CONTENTS.json` inventories. Artifacts are retained for 14 days.

## Run locally

```bash
python scripts/extract_zip.py uploads/latest.zip
```

By default, files are extracted to `extracted/<zip-filename-without-extension>/`. Use `--output` to choose another directory.

The extractor checks archive integrity, rejects path traversal and symbolic links, refuses to overwrite files in a non-empty output directory, and applies limits of 20,000 entries and 1.5 GiB uncompressed data by default.

**Note:** Uploading a ZIP does not execute repository code automatically. Extraction runs only when you manually trigger the GitHub Actions workflow.
