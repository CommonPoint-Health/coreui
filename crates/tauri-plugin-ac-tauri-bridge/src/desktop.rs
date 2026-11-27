use serde::de::DeserializeOwned;
use tauri::{plugin::PluginApi, AppHandle, Runtime};

use crate::models::*;

pub fn init<R: Runtime, C: DeserializeOwned>(
  app: &AppHandle<R>,
  _api: PluginApi<R, C>,
) -> crate::Result<AcTauriBridge<R>> {
  Ok(AcTauriBridge(app.clone()))
}

/// Access to the ac-tauri-bridge APIs.
pub struct AcTauriBridge<R: Runtime>(AppHandle<R>);

impl<R: Runtime> AcTauriBridge<R> {
  pub fn ping(&self, payload: PingRequest) -> crate::Result<PingResponse> {
    Ok(PingResponse {
      value: payload.value,
    })
  }
}
