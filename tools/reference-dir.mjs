// SPDX-License-Identifier: LGPL-3.0-or-later
//
// reference-dir.mjs
//
// Where the upstream source trees (libadwaita, GTK, Adwaita fonts,
// OpenDyslexic, Terra) live on this machine. They are not part of the
// repository, so no tool assumes a location: set CPUI_REFERENCE_DIR to the
// folder that holds them (e.g. libadwaita-main/, gtk-main/, adwaita-fonts-main/),
// or pass the path on the command line where a tool accepts one.

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const REFERENCE_ENV = 'CPUI_REFERENCE_DIR';

/** The upstream source folder from CPUI_REFERENCE_DIR, or undefined when it is not set. */
export function optionalReferenceDir() {
  const dir = process.env[REFERENCE_ENV];
  return dir ? resolve(dir) : undefined;
}

/** The upstream source folder; exits with a usage hint when it is not set or missing. */
export function referenceDir(tool) {
  const dir = optionalReferenceDir();
  if (!dir) {
    console.error(`${tool}: set ${REFERENCE_ENV} to the folder holding the upstream source trees (see README).`);
    process.exit(2);
  }
  if (!existsSync(dir)) {
    console.error(`${tool}: ${REFERENCE_ENV}=${dir} does not exist.`);
    process.exit(2);
  }
  return dir;
}
