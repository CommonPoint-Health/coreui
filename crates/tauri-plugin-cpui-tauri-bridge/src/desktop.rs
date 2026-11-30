use serde::de::DeserializeOwned;
use tauri::{plugin::PluginApi, AppHandle, Runtime};

use crate::models::*;

pub fn init<R: Runtime, C: DeserializeOwned>(
  app: &AppHandle<R>,
  _api: PluginApi<R, C>,
) -> crate::Result<CpuiTauriBridge<R>> {
  Ok(CpuiTauriBridge(app.clone()))
}

/// Access to the cpui-tauri-bridge APIs.
pub struct CpuiTauriBridge<R: Runtime>(AppHandle<R>);

impl<R: Runtime> CpuiTauriBridge<R> {
  pub fn ping(&self, payload: PingRequest) -> crate::Result<PingResponse> {
    Ok(PingResponse {
      value: payload.value,
    })
  }
}
