#!/bin/bash
# SPDX-License-Identifier: LGPL-3.0-or-later
#
# Runs one reference app on the Broadway backend (http://<host>:8085/).
# Usage: run.sh <widget-factory|adwaita-demo> <mode>
#   mode: light | dark | hc | hc-dark | accent-<name>   (libadwaita's debug variables)
#
# Mounts: /src/fonts (upstream adwaita-fonts-main), /src/icons (icons/, the
# Adwaita Clinical icon set, decision 0006), /build (built by build.sh); all read-only.
set -euo pipefail

app="${1:?app}"
mode="${2:-light}"

# Upstream Adwaita fonts and the library's own icon set, so GTK renders with
# the same fonts and icons the web library bundles.
mkdir -p ~/.local/share/fonts ~/.config/gtk-4.0
ln -sf /src/fonts/sans/*.ttf /src/fonts/mono/*.ttf ~/.local/share/fonts/
fc-cache -f >/dev/null

# The icon set as a theme named Adwaita: 16px symbolic icons at the top level,
# 32px-only icons in 32x32/, plus the upstream-name aliases from aliases.json.
theme=~/.local/share/icons/Adwaita
mkdir -p "$theme/symbolic" "$theme/32x32"
ln -sf /src/icons/*.svg "$theme/symbolic/"
ln -sf /src/icons/32x32/*.svg "$theme/32x32/"
python3 - "$theme" <<'PY'
import json, os, sys
theme = sys.argv[1]
aliases = json.load(open('/src/icons/aliases.json'))['aliases']
for name, target in aliases.items():
    for sub in ('symbolic', '32x32'):
        src = f'/src/icons/{"32x32/" if sub == "32x32" else ""}{target}.svg'
        dst = f'{theme}/{sub}/{name}.svg'
        if os.path.exists(src) and not os.path.lexists(dst):
            os.symlink(src, dst)
PY
cat > "$theme/index.theme" <<'THEME'
[Icon Theme]
Name=Adwaita
Comment=Adwaita Clinical icon set (GTK reference captures)
Inherits=hicolor
Directories=symbolic,32x32

[symbolic]
Size=16
MinSize=8
MaxSize=512
Type=Scalable

[32x32]
Size=32
MinSize=24
MaxSize=512
Type=Scalable
THEME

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
