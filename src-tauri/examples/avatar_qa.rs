// Separate executable. The production app never exposes the QA channel.
#[path = "../src/placement.rs"]
mod placement;
use std::{thread, time::Duration};
use tauri::{Manager, WebviewWindow};

// No desktop cursor access. Leave the test window click-through throughout.
#[tauri::command]
fn probe() -> Option<(f64, f64)> {
    None
}

#[tauri::command]
fn progress(minute: u32, fps: f64, hz: f64) {
    println!("Minuto {minute} · {fps:.2} FPS · {hz:.2} Hz");
}

#[tauri::command]
fn result(window: WebviewWindow, data: String, success: bool) {
    println!("WEBKIT {}", data);
    window.app_handle().exit(if success { 0 } else { 1 });
}

fn main() {
    let mut context = tauri::generate_context!();
    context.config_mut().app.windows[0].incognito = true;
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![probe, result, progress])
        .setup(|app| {
            let window = app.get_webview_window("main").expect("janela de QA");
            placement::show_avatar(&window)?;
            thread::spawn(move || {
                let soak = std::env::args().any(|arg| arg == "--soak");
                let tracking = soak || std::env::args().any(|arg| arg == "--tracking");
                let script = if tracking {
                    include_str!("../../scripts/tracking-webkit.js")
                } else {
                    include_str!("../../scripts/webkit-qa.js")
                };
                let script = format!("window.soak={};{}", soak, script);
                for _ in 0..if soak { 2100 } else if tracking { 300 } else { 120 } {
                    thread::sleep(Duration::from_millis(500));
                    if window.eval(&script).is_err() {
                        break;
                    }
                }
                eprintln!("Timeout no WebKit");
                window.app_handle().exit(1);
            });
            Ok(())
        })
        .run(context)
        .expect("Falha no teste do avatar");
}
