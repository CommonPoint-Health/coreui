#!/bin/bash
# SPDX-License-Identifier: LGPL-3.0-or-later
#
# Runs one reference app on the Broadway backend (http://<host>:8085/).
# Usage: run.sh <widget-factory|adwaita-demo> <mode>
#   mode: light | dark | hc | hc-dark | accent-<name>   (libadwaita's debug variables)
#
# Mounts: /src/fonts (reference/adwaita-fonts-main), /src/icons
# (reference/adwaita-icon-theme-master), /build (built by build.sh); all read-only.
set -euo pipefail

app="${1:?app}"
mode="${2:-light}"

# Fonts and icon theme from reference/, so GTK renders with the same fonts
# and icons the web library bundles.
mkdir -p ~/.local/share/fonts ~/.local/share/icons/Adwaita ~/.config/gtk-4.0
ln -sf /src/fonts/sans/*.ttf /src/fonts/mono/*.ttf ~/.local/share/fonts/
fc-cache -f >/dev/null
ln -sf /src/icons/index.theme ~/.local/share/icons/Adwaita/index.theme
for d in /src/icons/Adwaita/*/; do ln -sfn "$d" ~/.local/share/icons/Adwaita/"$(basename "$d")"; done

cat > ~/.config/gtk-4.0/settings.ini <<'INI'
[Settings]
gtk-font-name=Adwaita Sans 11
gtk-icon-theme-name=Adwaita
gtk-enable-animations=false
gtk-cursor-blink=false
INI

case "$mode" in
  light) export ADW_DEBUG_COLOR_SCHEME=prefer-light ;;
  dark) export ADW_DEBUG_COLOR_SCHEME=prefer-dark ;;
  hc) export ADW_DEBUG_COLOR_SCHEME=prefer-light ADW_DEBUG_HIGH_CONTRAST=1 ;;
  hc-dark) export ADW_DEBUG_COLOR_SCHEME=prefer-dark ADW_DEBUG_HIGH_CONTRAST=1 ;;
  accent-*) export ADW_DEBUG_COLOR_SCHEME=prefer-light ADW_DEBUG_ACCENT_COLOR="${mode#accent-}" ;;
  *) echo "unknown mode $mode" >&2; exit 2 ;;
esac

gtk4-broadwayd :5 --address 0.0.0.0 &
sleep 1
export GDK_BACKEND=broadway BROADWAY_DISPLAY=:5

case "$app" in
  widget-factory) LD_PRELOAD="$PREFIX/lib64/adw-preload.so" exec gtk4-widget-factory ;;
  adwaita-demo) exec adwaita-1-demo ;;
  *) echo "unknown app $app" >&2; exit 2 ;;
esac
