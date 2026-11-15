#!/bin/bash
# SPDX-License-Identifier: LGPL-3.0-or-later
#
# Builds GTK (with Broadway and the widget factory) and libadwaita (with its
# demo) from the read-only reference trees into /build (a named volume).
# Options are taken from reference/gtk-main/meson.options and
# reference/libadwaita-main/meson_options.txt.
#
# Mounts: /src/gtk, /src/libadwaita (ro), /build (rw volume).
set -euo pipefail

JOBS="${JOBS:-3}"

setup() { # <build dir> <source dir> <options…>
  local build="$1" src="$2"
  shift 2
  if [ -f "$build/build.ninja" ]; then
    meson setup --reconfigure "$build" "$src" "$@"
  else
    meson setup "$build" "$src" "$@"
  fi
}

common=(--prefix="$PREFIX" --libdir=lib64 --buildtype=release --wrap-mode=nodownload)

setup /build/gtk /src/gtk "${common[@]}" \
  -Dbroadway-backend=true -Dx11-backend=false -Dwayland-backend=false \
  -Dmedia-gstreamer=disabled -Dvulkan=disabled -Dprint-cups=disabled \
  -Dintrospection=disabled -Ddocumentation=false -Dman-pages=false \
  -Dbuild-demos=true -Dbuild-examples=false -Dbuild-tests=false -Dbuild-testsuite=false
meson compile -C /build/gtk -j "$JOBS"
meson install -C /build/gtk --quiet

# ministream: libadwaita main depends on it and Fedora does not package it.
# Fetch exactly the revision libadwaita pins in subprojects/ministream.wrap
# (decision 0005) and build it with the options libadwaita's meson.build
# passes, installed into the prefix so pkg-config finds it.
wrap=/src/libadwaita/subprojects/ministream.wrap
ms_url=$(sed -n 's/^url *= *//p' "$wrap")
ms_rev=$(sed -n 's/^revision *= *//p' "$wrap")
if [ "$(cat /build/ministream.rev 2>/dev/null)" != "$ms_rev" ]; then
  rm -rf /build/ministream-src /build/ministream
  git clone --depth 1 --branch "$ms_rev" "$ms_url" /build/ministream-src
  echo "$ms_rev" > /build/ministream.rev
fi
setup /build/ministream /build/ministream-src "${common[@]}" \
  -Dintrospection=disabled -Das-compare=disabled -Dtests=false -Ddefault_library=static
meson compile -C /build/ministream -j "$JOBS"
meson install -C /build/ministream --quiet

setup /build/libadwaita /src/libadwaita "${common[@]}" \
  -Dintrospection=disabled -Dvapi=false -Dtests=false -Dexamples=true -Ddocumentation=false
meson compile -C /build/libadwaita -j "$JOBS"
meson install -C /build/libadwaita --quiet

# Loads libadwaita's stylesheet into GTK-only apps (the widget factory), see adw-preload.c.
gcc -shared -fPIC -O2 -o "$PREFIX/lib64/adw-preload.so" /usr/local/bin/adw-preload.c \
  $(pkg-config --cflags --libs libadwaita-1) -ldl

glib-compile-schemas "$PREFIX/share/glib-2.0/schemas"
echo "built: $(gtk4-widget-factory --version 2>/dev/null || echo gtk4-widget-factory) / adwaita-1-demo"
