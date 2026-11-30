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
use desktop::CpuiTauriBridge;
#[cfg(mobile)]
use mobile::CpuiTauriBridge;

/// Extensions to [`tauri::App`], [`tauri::AppHandle`] and [`tauri::Window`] to access the cpui-tauri-bridge APIs.
pub trait CpuiTauriBridgeExt<R: Runtime> {
  fn cpui_tauri_bridge(&self) -> &CpuiTauriBridge<R>;
}

impl<R: Runtime, T: Manager<R>> crate::CpuiTauriBridgeExt<R> for T {
  fn cpui_tauri_bridge(&self) -> &CpuiTauriBridge<R> {
    self.state::<CpuiTauriBridge<R>>().inner()
  }
}

/// Initializes the plugin.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("cpui-tauri-bridge")
    .invoke_handler(tauri::generate_handler![commands::ping])
    .setup(|app, api| {
      #[cfg(mobile)]
      let cpui_tauri_bridge = mobile::init(app, api)?;
      #[cfg(desktop)]
      let cpui_tauri_bridge = desktop::init(app, api)?;
      app.manage(cpui_tauri_bridge);
      Ok(())
    })
    .build()
}
