// SPDX-License-Identifier: LGPL-3.0-or-later
//
// LD_PRELOAD shim: GTK's widget factory is a plain GTK app, so it would
// render with GTK's Default theme, which CLAUDE.md says not to use. This
// calls adw_init() when its GtkApplication starts, so it renders with
// libadwaita's stylesheet and honours the ADW_DEBUG_* variables, like any
// libadwaita app. The upstream sources are not modified.
#define _GNU_SOURCE
#include <dlfcn.h>
#include <adwaita.h>

static void
on_startup (GApplication *app, gpointer data)
{
  adw_init ();
}

GtkApplication *
gtk_application_new (const char *application_id, GApplicationFlags flags)
{
  static GtkApplication *(*real) (const char *, GApplicationFlags) = NULL;
  GtkApplication *app;

  if (!real)
    real = dlsym (RTLD_NEXT, "gtk_application_new");

  app = real (application_id, flags);
  g_signal_connect_after (app, "startup", G_CALLBACK (on_startup), NULL);
  return app;
}
