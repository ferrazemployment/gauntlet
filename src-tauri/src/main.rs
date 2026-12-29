use tauri::{LogicalPosition, Manager, PhysicalPosition, PhysicalSize, WebviewWindow};

// Only return coordinates inside the avatar. Transparent pixels belong to
// the underlying desktop unless a drag started on a piece of the model.
#[tauri::command]
fn probe(window: WebviewWindow, hit: bool, dragging: bool) -> tauri::Result<Option<(f64, f64)>> {
    let cursor = window.cursor_position()?;
    let origin = window.inner_position()?;
    let size = window.inner_size()?;
    // On macOS Tao uses the primary display scale for the global cursor
    // and the window display scale for its origin and size.
    let scale = window.scale_factor()?;
    let primary_scale = window.primary_monitor()?.map_or(scale, |m| m.scale_factor());
    let x = cursor.x * scale / primary_scale - f64::from(origin.x);
    let y = cursor.y * scale / primary_scale - f64::from(origin.y);
    let inside = x >= 0. && y >= 0. && x < f64::from(size.width) && y < f64::from(size.height);
    window.set_ignore_cursor_events(!(dragging || (inside && hit)))?;
    if !inside {
        return Ok(None);
    }
    Ok(Some((x / scale, y / scale)))
}

#[tauri::command]
fn move_avatar(window: WebviewWindow, x: f64, y: f64) -> tauri::Result<()> {
    if window.label() == "main" && x.is_finite() && y.is_finite() {
        window.set_position(LogicalPosition::new(x.round(), y.round()))?;
    }
    Ok(())
}

#[tauri::command]
fn quit_avatar(window: WebviewWindow) -> tauri::Result<()> {
    window.close()
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![probe, move_avatar, quit_avatar])
        .setup(|app| {
            let window = app.get_webview_window("main").expect("janela principal");
            window.set_ignore_cursor_events(true)?;
            if let Some(monitor) = window.current_monitor()? {
                let area = monitor.work_area();
                // One transparent surface, sized before the first frame. The
                // compact avatar uses the lower right corner until zoomed.
                let height = area.size.height;
                let width = area.size.width.min(
                    (0.90 * f64::from(height) + 36. * monitor.scale_factor()).round() as u32,
                );
                window.set_size(PhysicalSize::new(width, height))?;
                window.set_position(PhysicalPosition::new(
                    area.position.x + (area.size.width - width) as i32,
                    area.position.y,
                ))?;
            }
            window.show()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Falha ao iniciar o avatar");
}
