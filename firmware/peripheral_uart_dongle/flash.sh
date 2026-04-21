#!/usr/bin/env bash
# Package the Zephyr peripheral_uart build as a DFU zip and flash the
# EBYTE E104-BT5040U+ dongle via its Open Bootloader.
#
# Put the dongle in DFU mode first (press the small side button). In
# DFU mode it enumerates as /dev/tty.usbmodem* on macOS.
#
# Usage:
#   ./flash.sh                                    # auto-detect port
#   DFU_PORT=/dev/tty.usbmodemXXXX ./flash.sh     # explicit port
#
# ============================================================
# IMPORTANT: `--sd-req 0` semantics on this bootloader
# ============================================================
# The factory bootloader treats sd-req=0 as "the app REPLACES the
# SoftDevice": it erases the SD region and writes the app starting
# at MBR_SIZE (0x1000). That is exactly what we want for Zephyr,
# which has its own BT controller and links for 0x1000 (see the
# board's CONFIG_FLASH_LOAD_OFFSET).
#
# One-way trip: after this flash, the s140 SoftDevice that lives at
# 0x00000..0x27000 is GONE. If you later want to rebuild the SDK 17
# firmware you must first recover the SD via firmware/sd_only.zip;
# see project_dongle_dfu.md for the procedure.
# ============================================================
set -euo pipefail

FW_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NRFUTIL="$FW_DIR/../tools/nrfutil"
KEY="$FW_DIR/../dfu_throwaway.pem"
BUILD_DIR="${BUILD_DIR:-$FW_DIR/build}"

# Sysbuild puts the hex one level deeper; accept either layout.
HEX=""
for candidate in \
    "$BUILD_DIR/peripheral_uart_dongle/zephyr/zephyr.hex" \
    "$BUILD_DIR/zephyr/zephyr.hex"
do
    if [[ -f "$candidate" ]]; then
        HEX="$candidate"
        break
    fi
done
if [[ -z "$HEX" ]]; then
    echo "ERROR: zephyr.hex not found under $BUILD_DIR." >&2
    echo "       Run ./build.sh first." >&2
    exit 1
fi

PKG="$BUILD_DIR/peripheral_uart_dongle.zip"

echo "==> Packaging DFU ($PKG)"
rm -f "$PKG"
# EBYTE's bootloader has signature verification disabled in
# nrf_dfu_validation.c, so the signing key does not actually gate
# install. We pass --key-file anyway because nrfutil refuses to
# generate a package without one, and we reuse the same throwaway
# key the SDK 17 builds use for consistency.
"$NRFUTIL" pkg generate \
    --hw-version 52 \
    --sd-req 0 \
    --application "$HEX" \
    --application-version 1 \
    --key-file "$KEY" \
    "$PKG"

DFU_PORT="${DFU_PORT:-}"
if [[ -z "$DFU_PORT" ]]; then
    # Pick the first usbmodem device; if there are several, tell the
    # user to set DFU_PORT explicitly instead of guessing.
    # (macOS bash 3.2 has no `mapfile`, so we collect portably.)
    PORTS=()
    for p in /dev/tty.usbmodem*; do
        [[ -e "$p" ]] && PORTS+=("$p")
    done
    if [[ ${#PORTS[@]} -eq 0 ]]; then
        echo "ERROR: no /dev/tty.usbmodem* port found." >&2
        echo "       Put the dongle in DFU mode (press the side button) and retry." >&2
        exit 1
    elif [[ ${#PORTS[@]} -gt 1 ]]; then
        echo "ERROR: multiple usbmodem ports detected:" >&2
        printf '       %s\n' "${PORTS[@]}" >&2
        echo "       Re-run with DFU_PORT=<path> to pick one." >&2
        exit 1
    fi
    DFU_PORT="${PORTS[0]}"
fi

if [[ ! -e "$DFU_PORT" ]]; then
    echo "ERROR: $DFU_PORT does not exist." >&2
    echo "       Put the dongle in DFU mode (press the side button) and retry." >&2
    exit 1
fi

echo "==> Flashing $HEX via $DFU_PORT"
"$NRFUTIL" dfu usb-serial -pkg "$PKG" -p "$DFU_PORT"

echo "==> Done. The dongle will reboot into the new app; it no longer"
echo "    enumerates USB CDC until Zephyr's cdc_acm_uart finishes init"
echo "    (~1s). The app-mode serial port name differs from the DFU one."
