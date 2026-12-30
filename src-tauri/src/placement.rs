use tauri::{PhysicalPosition, PhysicalSize, WebviewWindow};

pub fn show_avatar(window: &WebviewWindow) -> tauri::Result<()> {
    window.set_ignore_cursor_events(true)?;
    if let Some(monitor) = window.current_monitor()? {
        let area = monitor.work_area();
        // Compact avatar in the lower right corner.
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
    window.show()
}
