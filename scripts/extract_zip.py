#!/usr/bin/env python3
"""Safely extract a ZIP archive and create a machine-readable file inventory.

Usage:
  python scripts/extract_zip.py uploads/latest.zip
  python scripts/extract_zip.py uploads/latest.zip --output extracted/latest
"""
from __future__ import annotations

import argparse
import json
import sys
import zipfile
from pathlib import Path, PurePosixPath

DEFAULT_MAX_FILES = 20_000
DEFAULT_MAX_BYTES = 1_500 * 1024 * 1024  # 1.5 GiB uncompressed


def safe_destination(root: Path, member_name: str) -> Path:
    # ZIP paths are POSIX paths, regardless of the host operating system.
    if "\\\\" in member_name:
        raise ValueError(f"Backslashes are not allowed in ZIP paths: {member_name!r}")
    member = PurePosixPath(member_name)
    if member.is_absolute() or any(part in ("..", "") for part in member.parts):
        raise ValueError(f"Unsafe archive path: {member_name!r}")
    if member.parts and ":" in member.parts[0]:
        raise ValueError(f"Drive-qualified archive path is not allowed: {member_name!r}")

    destination = (root / Path(*member.parts)).resolve()
    resolved_root = root.resolve()
    if destination != resolved_root and resolved_root not in destination.parents:
        raise ValueError(f"Archive member escapes extraction directory: {member_name!r}")
    return destination


def extract_archive(archive_path: Path, output_dir: Path, max_files: int, max_bytes: int) -> dict:
    if not archive_path.is_file():
        raise FileNotFoundError(f"ZIP file not found: {archive_path}")
    if output_dir.exists() and any(output_dir.iterdir()):
        raise FileExistsError(
            f"Output directory is not empty: {output_dir}. "
            "Choose a new --output directory or clear it deliberately."
        )

    output_dir.mkdir(parents=True, exist_ok=True)
    records = []
    total_bytes = 0

    with zipfile.ZipFile(archive_path, "r") as archive:
        bad_member = archive.testzip()
        if bad_member:
            raise zipfile.BadZipFile(f"CRC check failed for archive member: {bad_member}")

        infos = archive.infolist()
        if len(infos) > max_files:
            raise ValueError(f"Archive has {len(infos)} entries; limit is {max_files}.")

        for info in infos:
            destination = safe_destination(output_dir, info.filename)
            # Reject Unix symlinks so extraction cannot create links outside the tree.
            unix_mode = (info.external_attr >> 16) & 0xFFFF
            if (unix_mode & 0o170000) == 0o120000:
                raise ValueError(f"Symbolic links are not allowed in ZIP archives: {info.filename}")

            if info.is_dir():
                destination.mkdir(parents=True, exist_ok=True)
                continue

            total_bytes += info.file_size
            if total_bytes > max_bytes:
                raise ValueError(
                    f"Uncompressed archive size exceeds the {max_bytes:,}-byte safety limit."
                )

            destination.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info, "r") as source, destination.open("xb") as target:
                while True:
                    chunk = source.read(1024 * 1024)
                    if not chunk:
                        break
                    target.write(chunk)

            records.append({
                "path": info.filename,
                "size_bytes": info.file_size,
                "compressed_bytes": info.compress_size,
            })

    inventory = {
        "archive": str(archive_path),
        "output_directory": str(output_dir),
        "file_count": len(records),
        "total_uncompressed_bytes": total_bytes,
        "files": records,
    }
    inventory_path = output_dir / "ZIP_CONTENTS.json"
    inventory_path.write_text(json.dumps(inventory, indent=2), encoding="utf-8")

    report = [
        f"# ZIP contents: {archive_path.name}",
        "",
        f"- Files extracted: {len(records)}",
        f"- Total uncompressed size: {total_bytes:,} bytes",
        f"- Extraction directory: {output_dir}",
        "",
        "## File inventory",
        "",
    ]
    report.extend(f"- `{item['path']}` ({item['size_bytes']:,} bytes)" for item in records)
    (output_dir / "ZIP_CONTENTS.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    return inventory


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Path to the ZIP archive")
    parser.add_argument("--output", type=Path, help="Extraction directory")
    parser.add_argument("--max-files", type=int, default=DEFAULT_MAX_FILES)
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_MAX_BYTES)
    args = parser.parse_args()

    output = args.output or Path("extracted") / args.archive.stem
    try:
        inventory = extract_archive(args.archive, output, args.max_files, args.max_bytes)
    except (OSError, ValueError, zipfile.BadZipFile, RuntimeError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(f"Extracted {inventory['file_count']} files into {output}")
    print(f"Inventory: {output / 'ZIP_CONTENTS.md'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
