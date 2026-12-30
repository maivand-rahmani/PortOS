#!/bin/sh
# Opens files and folders in PortOS apps.
[ $# -gt 0 ] || { echo "usage: open <file or folder>..." >&2; exit 2; }
for target in "$@"; do
  path=$(realpath "$target" 2>/dev/null) && [ -e "$path" ] || { echo "open: $target: no such file or folder" >&2; exit 1; }
  case $path in
    /mnt/portos/*) echo "open ${path#/mnt/portos}" > /dev/hvc0 ;;
    *) echo "open: only files in /mnt/portos can be opened" >&2; exit 1 ;;
  esac
done
