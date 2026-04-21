# peripheral_uart_dongle

Out-of-tree Zephyr / nRF Connect SDK app that turns the EBYTE E104-BT5040U+
(PCA10059 nRF52840 dongle clone) into a dumb BLE NUS ⇄ USB-CDC bridge for
the ebuddy project.

## Upstream source

Vendored from **NCS v3.2.4** `nrf/samples/bluetooth/peripheral_uart` (CDC
variant). The original Nordic copyright / SPDX headers are preserved in
`src/main.c`, `CMakeLists.txt`, and `Kconfig`. `prj.conf` merges the
upstream `prj.conf` + `prj_cdc.conf` with our dongle-specific overrides;
section comments inside the file call out which settings came from where
and which are our overrides.

Upstream files we deliberately did **not** vendor:

- `boards/` — overlays/confs for other Nordic DKs we don't target
- `sysbuild/`, `Kconfig.sysbuild`, `sysbuild_bt_rpc.conf`, `nrf5340dk_*.conf`
  — multicore plumbing (we build for single-core nrf52840)
- `prj_minimal.conf` — unused config variant
- `usb.overlay` — our `app.overlay` replaces it on purpose (see the
  comment inside `app.overlay` for why)
- `sample.yaml`, `README.rst`, `VERSION` — upstream CI/docs metadata

## Build

Requires a working NCS v3.2.4 toolchain. If `ZEPHYR_BASE` is already
exported (e.g. you're in an activated NCS shell), the build script uses
it; otherwise it sources `$NCS_ROOT/zephyr/zephyr-env.sh`, where
`NCS_ROOT` defaults to `/opt/nordic/ncs/v3.2.4`.

```sh
./build.sh            # pristine build
./build.sh --keep     # incremental
NCS_ROOT=/path ./build.sh
```

The hex lands at `build/peripheral_uart_dongle/zephyr/zephyr.hex` (or
`build/zephyr/zephyr.hex` for non-sysbuild trees).

## Flash

Put the dongle in DFU mode (small side button) first, then:

```sh
./flash.sh                                # auto-detect port
DFU_PORT=/dev/tty.usbmodemXXXX ./flash.sh # explicit port
```

See the header comment in `flash.sh` — it documents the `--sd-req 0`
gotcha (the flash wipes the factory s140 SoftDevice; there's no going
back to the SDK 17 firmware without first recovering the SD via
`firmware/sd_only.zip`).
