#!/usr/bin/env bash
set -euo pipefail

app_dir_name="delta.app"
cli_name="delta"
app_id="dev.zed.Delta"
display_name="Delta"

bundle_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
prefix="${HOME}/.local"
destination="$prefix/$app_dir_name"
staged_destination="$prefix/.$app_dir_name.installing"
cli_link="$prefix/bin/delta"
link_cli=true

if [[ -e "$cli_link" || -L "$cli_link" ]]; then
    existing_target=""
    if [[ -L "$cli_link" ]]; then
        existing_target="$(readlink "$cli_link")"
    fi
    case "$existing_target" in
        "$prefix/delta.app/bin/delta"|"$prefix/delta-trunk.app/bin/delta-trunk"|"$prefix/delta-dev.app/bin/delta-dev") ;;
        *)
            echo "Warning: leaving $cli_link unchanged because it is not a link to an installed Delta bundle. To link the CLI, remove or rename it and rerun the installer." >&2
            link_cli=false
            ;;
    esac
fi

rm -rf "$staged_destination"
mkdir -p "$staged_destination" "$prefix/bin" "$prefix/share/applications" "$prefix/share/icons"
cp -a "$bundle_dir/." "$staged_destination/"
rm -rf "$destination"
mv "$staged_destination" "$destination"
if "$link_cli"; then
    ln -sfn "$destination/bin/$cli_name" "$cli_link"
fi
cp -a "$destination/share/icons/." "$prefix/share/icons/"
escaped_cli=$(printf '%s' "$destination/bin/$cli_name" | sed 's/[\\&|]/\\&/g')
sed "s|^Exec=$cli_name |Exec=\"$escaped_cli\" |" \
    "$destination/share/applications/$app_id.desktop" \
    > "$prefix/share/applications/$app_id.desktop"

command -v update-desktop-database >/dev/null 2>&1 && \
    update-desktop-database "$prefix/share/applications" 2>/dev/null || true
command -v gtk-update-icon-cache >/dev/null 2>&1 && \
    gtk-update-icon-cache -f -t "$prefix/share/icons/hicolor" 2>/dev/null || true
echo "Installed $display_name to $destination."
if "$link_cli"; then
    echo "Linked CLI at $cli_link."
    case ":${PATH:-}:" in
        *":$prefix/bin:"*|*":$prefix/bin/:"*) ;;
        *)
            printf '\nTo use delta in this shell, run:\n  export PATH="$HOME/.local/bin:$PATH"\n'
            echo "Add the same line to your shell configuration to keep it for future sessions."
            ;;
    esac
fi
