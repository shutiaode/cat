// Windows entry for the Shutiao build of KuroCat. The renderer only needs
// a tap pulse and normalized gaze. It never receives key codes or text.
use crate::{
    config::AppSettings,
    input_hook::{self, InputEvent},
};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, WebviewWindow, Wry,
};

static VISIBLE: AtomicBool = AtomicBool::new(true);
fn testing() -> bool {
    std::env::args().any(|a| a == "--smoke-test")
}

pub(crate) fn animate(app: &AppHandle, event: InputEvent) {
    if !VISIBLE.load(Ordering::Relaxed) {
        return;
    }
    match event {
        InputEvent::KeyDown { repeat: false, .. } => {
            let _ = app.emit_to("main", "shutiao-tap", ());
        }
        InputEvent::MouseMove { nx, ny, .. } => {
            let _ = app.emit_to("main", "shutiao-gaze", [nx, ny]);
        }
        _ => {}
    }
}

fn home(win: &WebviewWindow) {
    if let (Ok(Some(monitor)), Ok(size)) = (win.primary_monitor(), win.outer_size()) {
        let work = monitor.work_area();
        let margin = (16.0 * monitor.scale_factor()) as i32;
        let x = work.position.x + (work.size.width as i32 - size.width as i32 - margin).max(0);
        let y = work.position.y + (work.size.height as i32 - size.height as i32 - margin).max(0);
        let _ = win.set_position(tauri::PhysicalPosition::new(x, y));
    }
}
pub(crate) fn show(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        if !VISIBLE.swap(true, Ordering::SeqCst) {
            input_hook::set_hooks_paused(false)
        }
        let _ = win.show();
        let _ = app.emit_to("main", "shutiao-action", "demo");
    }
}

#[tauri::command]
fn show_pet_menu(window: WebviewWindow, menu: tauri::State<'_, Menu<Wry>>) -> Result<(), String> {
    window.popup_menu(menu.inner()).map_err(|e| e.to_string())
}

#[tauri::command]
fn pet_ready(app: AppHandle, window: WebviewWindow, style: String, frames: u32, strikes: u32) {
    if testing() {
        let valid = window.is_visible().unwrap_or(false)
            && frames >= 3
            && strikes > 0
            && matches!(style.as_str(), "default" | "cartoon" | "photo");
        app.exit(if valid { 0 } else { 3 });
    }
}

pub fn run() {
    let smoke = testing();
    if !smoke && !crate::acquire_single_instance_lock(false) {
        return;
    }
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![show_pet_menu, pet_ready])
        .setup(move |app| {
            let handle = app.handle().clone();
            let win = app.get_webview_window("main").ok_or("Missing pet window")?;
            let menu = Menu::new(app)?;
            for (id, title) in [
                ("demo", "试敲几下"),
                ("pet", "摸摸薯条"),
                ("default", "默认薯条"),
                ("cartoon", "蓬松薯条"),
                ("photo", "真实薯条"),
                ("smaller", "缩小"),
                ("larger", "放大"),
                ("home", "移回主屏右下角"),
                ("toggle", "隐藏或显示薯条"),
                ("quit", "退出薯条敲键盘"),
            ] {
                menu.append(&MenuItem::with_id(app, id, title, true, None::<&str>)?)?;
            }
            app.manage(menu.clone());
            TrayIconBuilder::new()
                .icon(
                    app.default_window_icon()
                        .ok_or("Missing tray icon")?
                        .clone(),
                )
                .tooltip("薯条敲键盘")
                .menu(&menu)
                .show_menu_on_left_click(true)
                .build(app)?;
            app.on_menu_event(|app, event| {
                let Some(win) = app.get_webview_window("main") else {
                    return;
                };
                let id = event.id().as_ref();
                match id {
                    "quit" => app.exit(0),
                    "home" => {
                        home(&win);
                        show(app);
                    }
                    "toggle" if VISIBLE.load(Ordering::Relaxed) => {
                        if win.hide().is_ok() {
                            VISIBLE.store(false, Ordering::SeqCst);
                            input_hook::set_hooks_paused(true);
                        }
                    }
                    "toggle" => show(app),
                    "larger" | "smaller" => {
                        if let (Ok(size), Ok(dpi)) = (win.inner_size(), win.scale_factor()) {
                            let step = if id == "larger" { 50.0 } else { -50.0 };
                            let side = (size.width as f64 / dpi + step).clamp(190.0, 440.0);
                            let _ = win.set_size(tauri::LogicalSize::new(side, side));
                            home(&win);
                        }
                    }
                    "demo" | "pet" | "default" | "cartoon" | "photo" => {
                        if !VISIBLE.load(Ordering::Relaxed) {
                            show(app);
                        }
                        let _ = app.emit_to("main", "shutiao-action", id);
                    }
                    _ => {}
                }
            });
            home(&win);
            win.show()?;
            if smoke {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(40));
                    handle.exit(4);
                });
            } else {
                crate::win_start_single_instance_wake_listener(handle.clone());
                crate::activity_stats::set_tracking_enabled(false);
                input_hook::set_expression_hotkeys_enabled(false);
                input_hook::set_pause_hotkey("");
                input_hook::set_hud_hotkey("");
                crate::privacy::start_password_privacy_watcher(
                    handle.clone(),
                    Arc::new(Mutex::new(AppSettings::default())),
                    Arc::new(AtomicBool::new(false)),
                );
                input_hook::start_global_hooks(handle);
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("无法启动薯条敲键盘");
}
