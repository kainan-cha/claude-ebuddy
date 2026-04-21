#!/usr/bin/env bash
# Build this out-of-tree app (vendored from NCS v3.2.4 `peripheral_uart`,
# CDC variant) for the EBYTE E104-BT5040U+ dongle. Does NOT flash; see
# flash.sh for that step.
#
# Usage:
#   ./build.sh            # clean build (pristine)
#   ./build.sh --pristine # same (explicit)
#   ./build.sh --keep     # incremental rebuild (reuse $BUILD_DIR)
#
# Env overrides:
#   NCS_ROOT       — path to NCS checkout (default /opt/nordic/ncs/v3.2.4).
#                    Used to source zephyr-env.sh. We no longer pull sources
#                    from this tree — main.c, prj.conf, and the overlay all
#                    live here.
#   NCS_TOOLCHAIN  — path to the NCS toolchain bundle that ships `west`,
#                    the Zephyr SDK, and the Python venv. Default: the only
#                    directory under /opt/nordic/ncs/toolchains/. Set
#                    explicitly if you have multiple toolchains installed.
#   BUILD_DIR      — path to write build artifacts into (default ./build)
set -euo pipefail

FW_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NCS_ROOT="${NCS_ROOT:-/opt/nordic/ncs/v3.2.4}"
BUILD_DIR="${BUILD_DIR:-$FW_DIR/build}"
BOARD="nrf52840dongle/nrf52840"

# Activate the NCS toolchain (puts `west`, zephyr-sdk, nrfutil, etc. on
# PATH). If the caller already has `west` resolvable, trust them.
if ! command -v west >/dev/null 2>&1; then
    if [[ -z "${NCS_TOOLCHAIN:-}" ]]; then
        # Expect exactly one bundle under /opt/nordic/ncs/toolchains/.
        CANDIDATES=(/opt/nordic/ncs/toolchains/*/)
        if [[ ${#CANDIDATES[@]} -eq 1 && -d "${CANDIDATES[0]}" ]]; then
            NCS_TOOLCHAIN="${CANDIDATES[0]%/}"
        else
            echo "ERROR: could not auto-detect NCS toolchain bundle under" >&2
            echo "       /opt/nordic/ncs/toolchains/. Set NCS_TOOLCHAIN=<path>." >&2
            exit 1
        fi
    fi
    export PATH="$NCS_TOOLCHAIN/bin:$NCS_TOOLCHAIN/usr/bin:$NCS_TOOLCHAIN/usr/local/bin:$NCS_TOOLCHAIN/opt/bin:$NCS_TOOLCHAIN/nrfutil/bin:$NCS_TOOLCHAIN/opt/zephyr-sdk/arm-zephyr-eabi/bin:$PATH"
    export ZEPHYR_TOOLCHAIN_VARIANT=zephyr
    export ZEPHYR_SDK_INSTALL_DIR="$NCS_TOOLCHAIN/opt/zephyr-sdk"
fi

# Populate ZEPHYR_BASE + west's workspace env.
if [[ -z "${ZEPHYR_BASE:-}" ]]; then
    ENV_SCRIPT="$NCS_ROOT/zephyr/zephyr-env.sh"
    if [[ ! -f "$ENV_SCRIPT" ]]; then
        echo "ERROR: ZEPHYR_BASE is unset and $ENV_SCRIPT was not found." >&2
        echo "       Either source your NCS environment first or set" >&2
        echo "       NCS_ROOT=<path to your NCS checkout> and retry." >&2
        exit 1
    fi
    # shellcheck disable=SC1090
    source "$ENV_SCRIPT"
fi

KEEP=0
case "${1:-}" in
    --keep) KEEP=1 ;;
    --pristine|"") KEEP=0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
esac

if [[ $KEEP -eq 0 ]]; then
    rm -rf "$BUILD_DIR"
fi

# Build this directory as the app. Zephyr auto-picks up `prj.conf` and
# `app.overlay` from $FW_DIR, so no EXTRA_* flags are needed.
west build \
    --board "$BOARD" \
    --build-dir "$BUILD_DIR" \
    "$FW_DIR"

HEX="$BUILD_DIR/peripheral_uart_dongle/zephyr/zephyr.hex"
# Sysbuild wraps the app one level deeper; fall back to the flat layout
# if the user's `west` version produces a non-sysbuild tree.
if [[ ! -f "$HEX" ]]; then
    HEX="$BUILD_DIR/zephyr/zephyr.hex"
fi

if [[ -f "$HEX" ]]; then
    echo "==> Build OK. HEX: $HEX"
else
    echo "==> Build finished but zephyr.hex was not found at either" >&2
    echo "    $BUILD_DIR/peripheral_uart_dongle/zephyr/zephyr.hex" >&2
    echo "    $BUILD_DIR/zephyr/zephyr.hex" >&2
    exit 1
fi
