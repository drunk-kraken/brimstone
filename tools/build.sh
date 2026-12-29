#!/bin/sh
# Compile the Blood v0.0.26 core to docs/brimstone.wasm.
set -eu
BLOOD="${BLOOD:-blood}"
cd "$(dirname "$0")/../core"
mkdir -p ../docs
BLOOD_TOOLCHAIN=local "$BLOOD" build brim.version -o ../docs/brimstone.wasm --emit cdylib --target wasm32-unknown-unknown --release
chmod 644 ../docs/brimstone.wasm
