# ebuddy

A standalone macOS desktop app that replaces the M5StickC ESP32 hardware used by the sibling `claude-desktop-buddy` project. It speaks the same BLE Nordic UART Service (NUS) protocol so the existing Claude Desktop "Hardware Buddy" bridge connects to it unchanged. See `REFERENCE.md` in that repo for the wire protocol.

## Architecture

```
[Claude Desktop bridge]  <--BLE NUS-->  [nRF52840 dongle]  <--USB CDC-->  [Tauri desktop app]
                                         (dumb bridge)                    (all UI + state)
```

The dongle is an EBYTE E104-BT5040U+ (PCA10059 clone) running an out-of-tree Zephyr / nRF Connect SDK v3.2.4 build of the `peripheral_uart` CDC sample. Its only job is to forward NUS RX/TX to USB-CDC. Same newline-delimited JSON on both sides of the bridge — no transformation.

All app logic lives in the Tauri (Rust backend + webview frontend) desktop app. The Rust backend does serial I/O, JSON line framing, and the protocol's ack state machine. **Do not pull in any BLE library on the host side** — BLE is the dongle's responsibility.

## Why this design

User wants the desk-pet experience without flashing/maintaining ESP32 firmware. Dongle approach was chosen over Nordic's pc-ble-driver because driving SoftDevice from host is fiddly on Apple Silicon and locks the host stack to Python/C++.

## V1 scope
- Connection status indicator
- Heartbeat snapshot display
- Approve/deny buttons
- Status ack responder

## Out of scope for V1
- Animated pet character
- Folder-push drop target
- BLE encryption / bonding

## Layout
- `firmware/peripheral_uart_dongle/` — out-of-tree Zephyr app for the dongle (vendored from NCS v3.2.4 `peripheral_uart`). See its README for upstream provenance.
- `firmware/tools/nrfutil` — Nordic `nrfutil` binary used by `peripheral_uart_dongle/flash.sh`
- `firmware/dfu_throwaway.pem` — DFU signing key (EBYTE bootloader skips signature verification, but `nrfutil pkg generate` refuses to run without one)
- `src/`, `src-tauri/`, `index.html`, `settings.html`, `vite.config.js` — Tauri desktop app (Rust backend + Vite/JS frontend)
- `hardware-assets/` — reference material for the alternate ESP32-S3 direction (schematics, datasheets, vendor demo)

## Flashing the dongle
Build + flash lives entirely in `firmware/peripheral_uart_dongle/`. Run `./build.sh` then `./flash.sh` from that directory with the dongle in DFU mode (press the small side button). The flash uses `--sd-req 0`, which on this bootloader means "app replaces SoftDevice" — a one-way trip that wipes the factory s140. See the header comment in `flash.sh` for details.
