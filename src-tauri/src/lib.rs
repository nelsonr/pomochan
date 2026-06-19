use std::sync::Mutex;
use std::time::Duration;
use time::Timestamp;

use tauri::async_runtime::JoinHandle;
use tauri::{Builder, Emitter, Manager};
use tauri_plugin_notification::NotificationExt;

const TIMER_DURATION_SECS: i64 = 60 * 25;

#[derive(Default)]
struct AppState {
    timer_task: Option<JoinHandle<()>>,
    timer_running: bool,
    timer_target_time: i64,
}

#[tauri::command]
fn start_timer(app: tauri::AppHandle) {
    println!("Start Timer");

    let app_handle = app.clone();
    let state = app.state::<Mutex<AppState>>();
    let mut state = state.lock().unwrap();

    if let Some(ref handle) = state.timer_task {
        handle.abort();
    }

    state.timer_running = true;
    state.timer_target_time = Timestamp::now().as_seconds() + TIMER_DURATION_SECS;
    state.timer_task = Some(tauri::async_runtime::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_secs(1)).await;

            let target_time = {
                let state_mutex = app_handle.state::<Mutex<AppState>>();
                let state = state_mutex.lock().unwrap();
                state.timer_target_time
            };
            let remaining_time = target_time - Timestamp::now().as_seconds();

            if remaining_time <= 0 {
                let _ = app_handle.emit("stop_timer", ());
                notify(&app_handle);
                stop_timer(app_handle);
                break;
            } else {
                let _ = app_handle.emit("tick", remaining_time);
            }
        }
    }));
}

#[tauri::command]
fn stop_timer(app: tauri::AppHandle) {
    println!("Stop Timer");

    let state = app.state::<Mutex<AppState>>();
    let mut state = state.lock().unwrap();

    if let Some(ref timer_task) = state.timer_task {
        timer_task.abort();
        state.timer_task = None;
        state.timer_running = false;
    }
}

fn notify(app: &tauri::AppHandle) {
    app.notification()
        .builder()
        .title("Pomochan")
        .body("Time is up! Take a break!")
        .show()
        .unwrap()
}

pub fn run() {
    Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            app.manage(Mutex::new(AppState::default()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![start_timer, stop_timer])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
