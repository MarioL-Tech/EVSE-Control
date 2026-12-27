"""Real elapsed time, release Reader process only. Docker --network none, no devices."""
import json
import math
import os
from pathlib import Path
import statistics
import struct
import sys
import tempfile
import time
import uuid

from automation_owner_test import Fixture, check, wait


START = bytes.fromhex("090641050000")
STOP = bytes.fromhex("090641050001")
TICKS = os.sysconf("SC_CLK_TCK")


def current(amps):
    return bytes.fromhex("09104100000204") + struct.pack(">I", amps * 1000)


def emit(**values):
    print(json.dumps(values, sort_keys=True), flush=True)


def resources(pid):
    proc = Path("/proc") / str(pid)
    fields = (proc / "stat").read_text().rsplit(")", 1)[1].split()
    rss = next(line for line in (proc / "smaps_rollup").read_text().splitlines() if line.startswith("Rss:"))
    return (int(fields[11]) + int(fields[12])) / TICKS, int(rss.split()[1]), len(list((proc / "fd").iterdir()))


def summary(samples):
    ordered = sorted(samples)
    return dict(n=len(samples), p50=round(statistics.median(samples), 2),
                p95=round(ordered[math.ceil(.95 * len(samples)) - 1], 2), maximum=round(ordered[-1], 2))


def sleep_until(deadline):
    time.sleep(max(0, deadline - time.monotonic()))


# Synthetic zero measured vehicle power, 3 x 230 V. Values are signed HOUSE
# measurements; the expected wire trace is independent of the Reader's output.
def window(f, number, cycles):
    begin = time.monotonic()
    cpu, _, _ = resources(f.process.pid)
    baseline = len(f.writes)
    reads = len(f.reads)
    expected = []
    memory, descriptors, inspections, automatic, manual = [], [], [], [], []
    idle = cycles == 0
    faults = 0
    for slot in range(9 * max(cycles, 1)):
        phase = slot % 9
        sleep_until(begin + slot * 10)
        issued = time.monotonic()
        frames = []
        operation = None
        if not idle:
            with f.lock:
                if phase in (0, 6):
                    # The HTTP worker publishes plan and meter separately.
                    # Stage the new surplus while manual control still owns it.
                    at, power, state = f.last_meter_read
                    check(issued - 4 < at <= issued + .1 and state == "live" and
                          power == (-4500 if phase == 0 else -5000), "meter not settled before activation")
                    f.mode = "pv" if phase == 0 else "custom"
                    f.guard = f.reply["automation"]["guard"]
                    f.activation = uuid.uuid4().hex
                    frames = [current(6 if phase == 0 else 7), START]
                elif phase == 1:
                    f.power = -6300
                    frames = [current(9)]
                elif phase == 2:
                    if (slot // 9) % 2:
                        f.house = "unavailable"
                        faults += 1
                    else:
                        f.power = 500
                    frames = [STOP]
                elif phase == 3:
                    f.power = -5600
                    f.house = "live"
                    frames = [current(8), START]
                elif phase in (4, 8):
                    operation, frames = "stop", [STOP]
                elif phase == 5:
                    # An old active PV profile still sees enough surplus.
                    # Neither the new sample nor Inspect may release the latch.
                    f.power = -5000
                elif phase == 7:
                    operation, frames = "set_current", [current(8)]
            if operation:
                ack = f.command(operation, 8000 if operation == "set_current" else 0)
                elapsed = time.monotonic() - issued
                check(ack["status"] == "acknowledged" and elapsed < 3, "manual deadline or result")
                manual.append(elapsed * 1000)
                if phase == 8:
                    with f.lock:
                        f.power = -4500
        expected.extend(frames)
        sleep_until(issued + 7)
        sent = time.monotonic()
        reply = f.command()
        latency = time.monotonic() - sent
        inspections.append(latency * 1000)
        check(reply["status"] == "ok" and latency < 3, "Inspect deadline or result")
        a = reply["automation"]
        with f.lock:
            writes = f.writes[baseline:]
            check(not f.errors and f.process.poll() is None, "Reader or serial failure")
            check([frame for _, frame in writes] == expected, f"wire trace mismatch at window {number} slot {slot}")
            check(a["requested_mode"] == f.mode and a["activation_id"] == f.activation, "wrong evaluated plan")
            if idle:
                check(not f.running and a["decision"] is None, "idle control unexpectedly active")
            else:
                check(f.running == (phase in (0, 1, 3, 6, 7)), "wrong simulated run state")
                state = ("charging", "charging", "source_unavailable" if f.house != "live" else "pausing",
                         "charging", "manual_override", "manual_override", "charging", "manual_override", "manual_override")[phase]
                check(a["state"] == state, f"slot {slot}: expected {state}, got {a['state']}")
                if state == "manual_override":
                    check(a["decision"] is None and a["guard"] != f.guard, "manual authority lost")
            if frames:
                first, last = writes[-len(frames)][0], writes[-1][0]
                check(issued <= first <= last < issued + 7, "unexpected wire time")
                if not operation:
                    automatic.append((last - issued) * 1000)
        _, rss, fd = resources(f.process.pid)
        memory.append(rss)
        descriptors.append(fd)
    sleep_until(begin + slot * 10 + 10)
    duration = time.monotonic() - begin
    utilization = 100 * (resources(f.process.pid)[0] - cpu) / duration
    with f.lock:
        # A compound Start also reads 4008, immediately after 4006.
        polls = [at for n, (at, addr) in enumerate(f.reads[reads:], reads)
                 if addr == 0x4008 and f.reads[n-1][1] != 0x4006]
        check(len(f.writes) == baseline + len(expected), "unexpected trailing write")
    gaps = [b - a for a, b in zip([begin] + polls, polls + [time.monotonic()])]
    emit(window=number, idle=idle, seconds=round(duration, 2), cpu_one_core_pct=round(utilization, 3),
         rss_kib=summary(memory), fd=summary(descriptors), inspect_ms=summary(inspections),
         manual_ms=summary(manual) if manual else None, input_to_wire_ms=summary(automatic) if automatic else None,
         writes=len(expected), telemetry_polls=len(polls), max_gap_s=round(max(gaps), 3),
         injected_house_losses=faults, unexpected_errors=0)
    check(max(gaps) < 3 and utilization < 15, "missing polls or excessive CPU")
    return utilization, statistics.median(memory), statistics.median(descriptors), max(memory), max(descriptors)


def run(binary, directory):
    f = Fixture(binary, directory, interval_ms=2000)
    try:
        # Valid topology from the beginning, but the persisted activation
        # must remain inert. Same 2 s telemetry and 10 s Inspect in all windows.
        with f.lock:
            f.topology = dict(phases=3, meter_includes_wallbox=True)
        wait(lambda: len([1 for _, a in f.reads if a == 0x4008]) >= 4, "initial polls", seconds=12)
        check(not f.writes and f.command()["status"] == "ok", "startup")
        before = window(f, 0, 0)
        series = [window(f, n, 4) for n in range(1, 6)]
        after = window(f, 6, 0)
        cpu, rss, fd, peaks, handles = zip(*series)
        check(max(cpu) - min(cpu) < 3 and max(rss) - min(rss) <= 4096 and max(fd) - min(fd) <= 2,
              "unstable resources across matched load windows")
        check(after[0] - before[0] < 3 and max(after[3], *peaks) - before[1] <= 4096
              and max(after[4], *handles) - before[2] <= 2, "growth above initial idle reference")
        check(len(f.writes) == 20 * 11, "unexpected total wire trace")
    finally:
        f.close()
    emit(result="passed", active_seconds=1800, cycles=20, writes=220, injected_house_losses=10)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="evse-soak-") as root:
        run(sys.argv[1], Path(root))
