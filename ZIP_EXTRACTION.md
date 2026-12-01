# Prototype ZIP extraction

The current approved prototype archive is committed at:

`prototype-inbox/dramora-dec-1-2026-1-58-08-am.zip`

## Automated extraction

A push containing a ZIP under `prototype-inbox/*.zip`, or a change to the extraction workflow, runs **Extract prototype ZIP** automatically. The workflow:

1. Validates the ZIP using `scripts/extract_zip.py`.
2. Extracts the source into `prototype-source/current/`.
3. Commits the extracted files to the repository.
4. Uploads a `dramora-prototype-extracted` artifact retained for 14 days.

The workflow can also be run manually from GitHub Actions. Set `zip_path` to the exact committed ZIP path.

**Current extraction:** successful. The archive contains 106 files and is persisted under `prototype-source/current/`.

## Safety

The extractor validates archive integrity, rejects path traversal and symbolic links, refuses to overwrite a non-empty output directory, and applies entry-count and uncompressed-size limits.

Uploading a ZIP does not execute its contents. The workflow only extracts source files; it does not run the prototype or install dependencies.

## Local extraction

```bash
python scripts/extract_zip.py prototype-inbox/dramora-dec-1-2026-1-58-08-am.zip --output prototype-source/local-review
```
