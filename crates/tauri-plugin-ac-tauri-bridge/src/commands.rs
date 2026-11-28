use tauri::{AppHandle, command, Runtime};

use crate::models::*;
use crate::Result;
use crate::AcTauriBridgeExt;

#[command]
pub(crate) async fn ping<R: Runtime>(
    app: AppHandle<R>,
    payload: PingRequest,
) -> Result<PingResponse> {
    app.ac_tauri_bridge().ping(payload)
}
