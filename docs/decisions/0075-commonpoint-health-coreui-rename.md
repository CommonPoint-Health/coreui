# 0075. CommonPoint Health CoreUI rename

Status: accepted (maintainer)

CommonPoint Health CoreUI is the project and package name. The implementation
is a port of libadwaita to Angular, adapted to CommonPoint's needs.

The public Angular and CSS namespaces change together:

- `Cpui<Name>` becomes `Cpui<Name>`.
- `cpui-<name>` becomes `cpui-<name>`.
- `--cpui-<name>` becomes `--cpui-<name>`.
- `data-cpui-<name>` becomes `data-cpui-<name>`.
- `cpui-tauri-*` becomes `cpui-tauri-*`.
- `CPUI_REFERENCE_DIR` becomes `CPUI_REFERENCE_DIR`.

The package and workspace use `commonpoint-health-coreui`. The
`cpui` namespace is public and does not retain compatibility aliases.

GNOME and upstream project names remain only in legal attribution, source
traceability, upstream snapshot/tool paths, and the explicit statement that
libadwaita was ported to Angular and adapted for CommonPoint.
