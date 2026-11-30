use tauri::{AppHandle, command, Runtime};

use crate::models::*;
use crate::Result;
use crate::CpuiTauriBridgeExt;

#[command]
pub(crate) async fn ping<R: Runtime>(
    app: AppHandle<R>,
    payload: PingRequest,
) -> Result<PingResponse> {
    app.cpui_tauri_bridge().ping(payload)
}
