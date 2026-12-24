#!/usr/bin/env bash
# APT can reuse an archive on size alone. Check it against the signed index
# before copying anything from the Actions cache into APT's archive directory.
set -euo pipefail
cd -- "$1"

packages=()
for file in *.deb; do
  [[ -f $file && ! -L $file && $file =~ ^([a-z0-9][a-z0-9+.-]+)_ ]] || continue
  packages+=("${BASH_REMATCH[1]}")
done
if (( ${#packages[@]} == 0 )); then exit 0; fi

# APT escapes the epoch separator in local archive names.
candidates=$(apt-cache --no-all-versions show "${packages[@]}" | awk '
  /^Package: /      { pkg = $2 }
  /^Version: /      { version = $2; gsub(/:/, "%3a", version) }
  /^Architecture: / { arch = $2 }
  /^SHA256: /       { print $2, pkg "_" version "_" arch ".deb" }
')

verified=()
while read -r hash file; do
  [[ -f $file && ! -L $file ]] || continue
  if printf '%s  %s\n' "$hash" "$file" | sha256sum --check --status; then
    verified+=("$file")
  fi
done <<< "$candidates"

echo "Reusing ${#verified[@]} verified Ubuntu packages."
if (( ${#verified[@]} )); then
  sudo install -m 0644 -t /var/cache/apt/archives -- "${verified[@]}"
fi
