use std::borrow::Cow;
use std::io::{Read, Write};
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use std::thread;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

type WritePort = Arc<Mutex<Option<Box<dyn serialport::SerialPort>>>>;

pub struct SerialHandle {
    write_port: WritePort,
    stop: Arc<AtomicBool>,
}

impl Default for SerialHandle {
    fn default() -> Self {
        Self {
            write_port: Arc::new(Mutex::new(None)),
            stop: Arc::new(AtomicBool::new(true)), // disconnected
        }
    }
}

impl SerialHandle {
    pub fn is_connected(&self) -> bool {
        !self.stop.load(Ordering::Relaxed)
    }

    pub fn send_line(&self, line: String) -> Result<(), String> {
        if self.stop.load(Ordering::Relaxed) {
            return Err("Not connected".into());
        }
        let mut guard = self.write_port.lock().unwrap();
        let port = guard
            .as_mut()
            .ok_or_else(|| "Port reconnecting, try again".to_string())?;
        log!("TX: {}", line.trim_end());
        port.write_all(line.as_bytes()).map_err(|e| e.to_string())?;
        port.flush().map_err(|e| e.to_string())
    }

    pub fn disconnect(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
        *self.write_port.lock().unwrap() = None;
    }

    pub fn connect(port_name: &str, app: AppHandle) -> Result<Self, String> {
        // Validate the port is openable before committing
        serialport::new(port_name, 115200)
            .timeout(Duration::from_millis(100))
            .open()
            .map_err(|e| format!("Failed to open {port_name}: {e}"))?;

        let write_port: WritePort = Arc::new(Mutex::new(None));
        let stop = Arc::new(AtomicBool::new(false));

        {
            let write_port = write_port.clone();
            let stop = stop.clone();
            let port_name = port_name.to_string();
            thread::spawn(move || run_reader(port_name, write_port, stop, app));
        }

        Ok(Self { write_port, stop })
    }
}

const MAX_RETRIES: u32 = 8;
const RETRY_DELAY: Duration = Duration::from_millis(750);
const READ_CHUNK_SIZE: usize = 256;
const MAX_LINE_BYTES: usize = 16 * 1024;

fn run_reader(port_name: String, write_port: WritePort, stop: Arc<AtomicBool>, app: AppHandle) {
    let mut consecutive_errors = 0u32;

    'reconnect: loop {
        if stop.load(Ordering::Relaxed) {
            break;
        }

        let port = match serialport::new(&port_name, 115200)
            .timeout(Duration::from_millis(100))
            .open()
        {
            Ok(p) => {
                consecutive_errors = 0;
                p
            }
            Err(e) => {
                consecutive_errors += 1;
                log!("open failed ({consecutive_errors}/{MAX_RETRIES}): {e}");
                if consecutive_errors > MAX_RETRIES {
                    log!("giving up after {MAX_RETRIES} failures");
                    break;
                }
                thread::sleep(RETRY_DELAY);
                continue 'reconnect;
            }
        };

        match port.try_clone() {
            Ok(wp) => *write_port.lock().unwrap() = Some(wp),
            Err(e) => {
                log!("try_clone failed: {e}");
                thread::sleep(RETRY_DELAY);
                continue 'reconnect;
            }
        }
        log!("port (re)opened");

        let mut reader = port;
        let mut read_buf = [0u8; READ_CHUNK_SIZE];
        let mut pending = Vec::<u8>::new();
        let mut dropping_fragment = false;
        let mut last_rx = Instant::now();
        // Don't send acks for the first second after (re)open — BLE connection
        // setup and parameter negotiation consume the Softdevice TX buffer, so
        // any hvx() call in the dongle's nus_data_handler returns
        // BLE_ERROR_NO_TX_PACKETS → APP_ERROR_CHECK fires → firmware resets USB.
        let opened_at = Instant::now();

        loop {
            if stop.load(Ordering::Relaxed) {
                break 'reconnect;
            }
            match reader.read(&mut read_buf) {
                Ok(0) => {
                    log!("reader: EOF, will reconnect");
                    *write_port.lock().unwrap() = None;
                    thread::sleep(RETRY_DELAY);
                    break;
                }
                Ok(n) => {
                    last_rx = Instant::now();
                    log_raw_chunk(&read_buf[..n]);

                    for &byte in &read_buf[..n] {
                        if dropping_fragment {
                            if matches!(byte, b'\n' | b'\r') {
                                dropping_fragment = false;
                            }
                            continue;
                        }

                        if pending.is_empty() && !matches!(byte, b'\n' | b'\r' | b'{') {
                            log!(
                                "desync — dropping partial line starting with byte {:?}",
                                byte as char
                            );
                            dropping_fragment = true;
                            continue;
                        }

                        if matches!(byte, b'\n' | b'\r') {
                            if pending.is_empty() {
                                continue;
                            }

                            if let Ok(line) = std::str::from_utf8(&pending) {
                                let trimmed = line.trim();
                                if !trimmed.is_empty() {
                                    log!("RX: {trimmed}");
                                    let settled =
                                        opened_at.elapsed() >= Duration::from_millis(1000);
                                    handle_message(trimmed, &write_port, &app, settled);
                                }
                            } else {
                                log!("utf8 error — raw bytes: {:?}", pending);
                            }

                            pending.clear();
                        } else {
                            pending.push(byte);
                            if pending.len() > MAX_LINE_BYTES {
                                log!(
                                    "dropping overlong line fragment ({} bytes)",
                                    pending.len()
                                );
                                pending.clear();
                            }
                        }
                    }
                }
                Err(ref e)
                    if matches!(
                        e.kind(),
                        std::io::ErrorKind::TimedOut
                            | std::io::ErrorKind::WouldBlock
                            | std::io::ErrorKind::Interrupted
                    ) =>
                {
                    if last_rx.elapsed() > Duration::from_secs(15) {
                        log!("reader: 15s silence from dongle");
                        last_rx = Instant::now();
                    }
                }
                Err(e) => {
                    log!("reader: {:?} — {e}, will reconnect", e.kind());
                    *write_port.lock().unwrap() = None;
                    consecutive_errors += 1;
                    if consecutive_errors > MAX_RETRIES {
                        log!("too many errors, disconnecting");
                        break 'reconnect;
                    }
                    thread::sleep(RETRY_DELAY);
                    break; // inner loop → retry open
                }
            }
        }
    }

    *write_port.lock().unwrap() = None;
    stop.store(true, Ordering::Relaxed);
    let _ = app.emit("serial-disconnected", ());
}

fn handle_message(line: &str, write_port: &WritePort, app: &AppHandle, settled: bool) {
    let clean: Cow<str> = if line.contains('\0') {
        line.replace('\0', "").into()
    } else {
        line.into()
    };
    let Ok(val) = serde_json::from_str::<serde_json::Value>(&clean) else {
        log!("parse error — raw bytes: {:?}", line.as_bytes());
        return;
    };

    if let Some(cmd) = val.get("cmd").and_then(|v| v.as_str()) {
        if !settled {
            log!("settling — dropping ack for cmd={cmd}");
            return;
        }
        // Capture the owner name the desktop sends on connect (see
        // REFERENCE.md § "One-shot on connect"). The frontend uses it
        // once, to greet the user in the speech bubble after the first
        // heartbeat lands.
        if cmd == "owner" {
            if let Some(name) = val.get("name").cloned() {
                let _ = app.emit("owner-set", name);
            }
        }
        let ack = match cmd {
            "status" => serde_json::json!({
                "ack": "status",
                "ok": true,
                "data": {
                    "name": "ebuddy",
                    "sec": false,
                    "sys": { "up": 0, "heap": 0 },
                    "stats": { "appr": 0, "deny": 0 }
                }
            }),
            "name" | "owner" | "unpair" => {
                serde_json::json!({ "ack": cmd, "ok": true, "n": 0 })
            }
            _ => {
                log!("unhandled cmd: {cmd}");
                return;
            }
        };
        let ack_str = format!("{ack}\n");
        log!("TX: {}", ack_str.trim_end());
        if let Ok(mut guard) = write_port.lock() {
            if let Some(port) = guard.as_mut() {
                // No flush — tcdrain() blocks until the dongle drains its USB RX buffer,
                // which causes EPIPE (mapped to BrokenPipe) if the dongle is busy with BLE.
                // CDC-ACM sends small writes immediately without needing an explicit drain.
                let _ = port.write_all(ack_str.as_bytes());
            }
        }
        return;
    }

    // Heartbeat snapshots carry a `total` field (see REFERENCE.md);
    // per-turn events carry `{"evt":"turn",...}` with the raw SDK content
    // array. Forward both — the frontend parses the shape it needs.
    if val.get("total").is_some() {
        let _ = app.emit("heartbeat", &val);
    } else if val.get("evt").and_then(|v| v.as_str()) == Some("turn") {
        let _ = app.emit("turn-event", &val);
    }
}

macro_rules! log {
    ($($arg:tt)*) => {
        eprintln!("[serial] {}", format!($($arg)*));
    };
}
use log;

fn log_raw_chunk(bytes: &[u8]) {
    if bytes.is_empty() {
        return;
    }

    let text = String::from_utf8_lossy(bytes);
    eprintln!("[cdc-raw] {:?}", text);
}
