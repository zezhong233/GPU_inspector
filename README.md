# GPU Inspector

A persistent DeepSeek Harness Web plugin for monitoring NVIDIA GPUs on the server that runs Harness.

## Features

- Live GPU utilization, memory, temperature, power, driver, and performance state.
- A five-second refresh interval and manual refresh.
- Green, yellow, and red availability colors.
- Horizontal availability gradients on GPU cards.
- Per-GPU detail pages with a vertical availability gradient.
- Per-user absolute memory and summed SM utilization.
- Per-process PID, name, memory, and SM utilization.
- Users sorted by absolute memory usage in MiB.
- Fixed memory color tiers: green below 2 GiB, blue from 2 to below 8 GiB, yellow from 8 to below 16 GiB, and red at 16 GiB or more.
- Chinese and English UI text.

## Requirements

- A DeepSeek Harness Web profile with the standard Web server, connection, locale, layout, sidebar, and slot services.
- NVIDIA drivers with `nvidia-smi` available on the Host.
- `ps` available on the Host for PID-to-user mapping.
- `nvidia-smi pmon` support for per-process SM utilization.

The plugin monitors the server running the Harness Host, not a remote machine used by an individual Session.

## Installation

Clone this repository, then install its absolute directory as a local Harness bundle with the Plugin Manager `install_bundle` operation. No package dependencies or build step are required.

## Data definitions

Availability is `100% - max(GPU utilization, memory usage)`. Green means at least 50%, yellow means 20–49%, and red means below 20%.

User memory is the sum of `used_memory` from `nvidia-smi --query-compute-apps`. User SM utilization is the sum of one `nvidia-smi pmon -c 1` sample across that user's processes on the selected GPU. A missing SM value is shown as unavailable and is not treated as zero.

The snapshot route uses Harness connection checks and rejects unauthenticated requests.
