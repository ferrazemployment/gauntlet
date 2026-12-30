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
fn result(window: WebviewWindow, data: String, success: bool) {
    println!("WEBKIT {}", data);
    window.app_handle().exit(if success { 0 } else { 1 });
}

fn main() {
    let mut context = tauri::generate_context!();
    context.config_mut().app.windows[0].incognito = true;
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![probe, result])
        .setup(|app| {
            let window = app.get_webview_window("main").expect("janela de QA");
            placement::show_avatar(&window)?;
            thread::spawn(move || {
                for _ in 0..120 {
                    thread::sleep(Duration::from_millis(500));
                    if window.eval(include_str!("../../scripts/webkit-qa.js")).is_err() {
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
