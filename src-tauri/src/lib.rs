use std::sync::{Arc, Mutex};
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder},
    AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindowBuilder,
};

mod serial;

struct SerialState(Arc<Mutex<serial::SerialHandle>>);

#[tauri::command]
fn list_ports() -> Vec<String> {
    serialport::available_ports()
        .unwrap_or_default()
        .into_iter()
        .filter(|p| {
            matches!(p.port_type, serialport::SerialPortType::UsbPort(_))
                && !p.port_name.starts_with("/dev/tty.")
        })
        .map(|p| p.port_name)
        .collect()
}

#[tauri::command]
fn connect(port: String, state: State<'_, SerialState>, app: AppHandle) -> Result<(), String> {
    {
        let mut handle = state.0.lock().unwrap();
        if handle.is_connected() {
            return Err("Already connected".into());
        }
        *handle = serial::SerialHandle::connect(&port, app.clone())?;
    }
    // Broadcast so both main + settings windows update their UI.
    let _ = app.emit(
        "connection-changed",
        serde_json::json!({ "connected": true, "port": port }),
    );
    Ok(())
}

#[tauri::command]
fn disconnect(state: State<'_, SerialState>, app: AppHandle) {
    state.0.lock().unwrap().disconnect();
    let _ = app.emit(
        "connection-changed",
        serde_json::json!({ "connected": false, "port": null }),
    );
}

#[tauri::command]
fn connection_status(state: State<'_, SerialState>) -> serde_json::Value {
    let connected = state.0.lock().unwrap().is_connected();
    serde_json::json!({ "connected": connected, "port": null })
}

#[tauri::command]
fn open_settings(app: AppHandle) {
    open_settings_window(&app);
}

#[tauri::command]
fn send_decision(
    id: String,
    decision: String,
    state: State<'_, SerialState>,
) -> Result<(), String> {
    let msg = serde_json::json!({
        "cmd": "permission",
        "id": id,
        "decision": decision
    });
    state.0.lock().unwrap().send_line(format!("{msg}\n"))
}

// Escape hatch for the slash CLI (`/name`, etc.). The frontend builds a
// complete JSON line (e.g. `{"cmd":"name","name":"clawd"}`) and this
// forwards it verbatim. `send_line` already errors with "Not connected"
// when the port is closed, so disconnected commands fail loudly.
#[tauri::command]
fn send_raw(line: String, state: State<'_, SerialState>) -> Result<(), String> {
    state.0.lock().unwrap().send_line(format!("{line}\n"))
}

// Open (or focus, if already open) the standalone settings window.
// Separate window so the main pet window stays minimal — no modal,
// no overlay, and the user can drag it anywhere on screen.
fn open_settings_window(app: &AppHandle) {
    if let Some(existing) = app.get_webview_window("settings") {
        let _ = existing.set_focus();
        let _ = existing.show();
        return;
    }

    let result = WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings.html".into()))
        .title("ebuddy — Settings")
        .inner_size(320.0, 360.0)
        .min_inner_size(280.0, 300.0)
        .resizable(false)
        .center()
        .build();

    if let Err(err) = result {
        eprintln!("failed to open settings window: {err}");
    }
}

// Tauri v2 replaces the default macOS app menu the moment we call
// `set_menu`, so we have to rebuild the standard boilerplate (about,
// hide, quit) alongside our Settings item. Only the Settings item has a
// custom id — the rest use the predefined variants so they keep
// native-feeling behavior (hide-others, window cycling, etc.).
fn build_menu(app: &AppHandle) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let settings = MenuItemBuilder::with_id("settings", "Settings…")
        .accelerator("CmdOrCtrl+,")
        .build(app)?;

    let app_menu = SubmenuBuilder::new(app, "ebuddy")
        .about(None)
        .separator()
        .item(&settings)
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .quit()
        .build()?;

    let edit_menu = SubmenuBuilder::new(app, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;

    let window_menu = SubmenuBuilder::new(app, "Window")
        .minimize()
        .fullscreen()
        .close_window()
        .build()?;

    MenuBuilder::new(app)
        .items(&[&app_menu, &edit_menu, &window_menu])
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(SerialState(Arc::new(Mutex::new(
            serial::SerialHandle::default(),
        ))))
        .invoke_handler(tauri::generate_handler![
            list_ports,
            connect,
            disconnect,
            connection_status,
            open_settings,
            send_decision,
            send_raw
        ])
        .setup(|app| {
            let menu = build_menu(app.handle())?;
            app.set_menu(menu)?;
            app.on_menu_event(|app, event| {
                if event.id() == "settings" {
                    open_settings_window(app);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
