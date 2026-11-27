use tauri::{
  plugin::{Builder, TauriPlugin},
  Manager, Runtime,
};

pub use models::*;

#[cfg(desktop)]
mod desktop;
#[cfg(mobile)]
mod mobile;

mod commands;
mod error;
mod models;

pub use error::{Error, Result};

#[cfg(desktop)]
use desktop::AcTauriBridge;
#[cfg(mobile)]
use mobile::AcTauriBridge;

/// Extensions to [`tauri::App`], [`tauri::AppHandle`] and [`tauri::Window`] to access the ac-tauri-bridge APIs.
pub trait AcTauriBridgeExt<R: Runtime> {
  fn ac_tauri_bridge(&self) -> &AcTauriBridge<R>;
}

impl<R: Runtime, T: Manager<R>> crate::AcTauriBridgeExt<R> for T {
  fn ac_tauri_bridge(&self) -> &AcTauriBridge<R> {
    self.state::<AcTauriBridge<R>>().inner()
  }
}

/// Initializes the plugin.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("ac-tauri-bridge")
    .invoke_handler(tauri::generate_handler![commands::ping])
    .setup(|app, api| {
      #[cfg(mobile)]
      let ac_tauri_bridge = mobile::init(app, api)?;
      #[cfg(desktop)]
      let ac_tauri_bridge = desktop::init(app, api)?;
      app.manage(ac_tauri_bridge);
      Ok(())
    })
    .build()
}
