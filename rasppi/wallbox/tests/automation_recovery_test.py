"""Docker only: restart the real reader, not its HTTP plan, PTY or broker."""
from pathlib import Path
import sys
import tempfile
import uuid

from automation_owner_test import Fixture, check, wait


START = [bytes.fromhex("0910410000020400001770"), bytes.fromhex("090641050000")]


def inspect(f, state):
    reply = f.command()
    a = reply["automation"]
    check(reply["status"] == "ok" and reply["hardware_max_ma"] == 32000,
          "reader or device limit unavailable")
    check(a["plan"] == a["house"] == "ok" and a["requested_mode"] == "pv" and
          a["activation_id"] == f.activation, "reader did not evaluate the live PV plan")
    check(a["state"] == state, f"expected {state}, got {a['state']}")
    if state == "awaiting_activation":
        check(a["decision"] is None, "inactive reader reported an automatic decision")
    return reply


def wait_for_polls(f):
    # Span an HTTP refresh and several dispatch slots without sending Inspect.
    offset = len(f.reads)

    def refreshed():
        polls = [t for t, addr in f.reads[offset:] if addr == 0x4008]
        return polls and polls[-1] - polls[0] >= 2.5

    wait(refreshed, "normal telemetry did not continue")


def run(binary, directory):
    f = Fixture(binary, directory)
    try:
        wait_for_polls(f)
        f.arm()
        wait(lambda: f.running, "initial PV activation never started")
        wait_for_polls(f)
        active = inspect(f, "charging")
        check(active["automation"]["guard"] == f.guard and
              [r for _, r in f.writes] == START, "initial PV Start not established")

        old = f.process
        old.terminate()
        check(old.wait(timeout=5) == 0, "first reader did not shut down cleanly")
        f.process = f.launch_reader()
        wait_for_polls(f)
        baseline = inspect(f, "awaiting_activation")
        guard = baseline["automation"]["guard"]
        check(baseline["session"] != active["session"] and guard != f.guard and
              baseline["automation"]["activation_id"] == active["automation"]["activation_id"],
              "restart must replace reader authority but retain the HTTP activation")
        check(f.running and [r for _, r in f.writes] == START,
              "restart took control of the still charging vehicle")

        # Vehicle returns to plugged/idle while MQTT is down. Live surplus
        # would permit immediate Start; neither reconnect nor Inspect may arm it.
        f.broker.stop()
        with f.lock:
            f.running = False
            offset = len(f.reads)
        wait(lambda: any(addr == 0x4008 for _, addr in f.reads[offset:]),
             "no idle telemetry during broker outage")
        f.broker.start()
        wait_for_polls(f)
        f.broker.receive("availability", lambda value: value == "online")
        # Telemetry and the control subscription reconnect independently.
        online = inspect(f, "awaiting_activation")
        check(online["session"] != baseline["session"], "control session did not rotate")
        f.reply = baseline
        stale = f.command("start", 6000)  # still using the pre-outage Inspect
        check(stale["status"] == "rejected" and stale["reason"] == "invalid_session",
              "broker reconnect accepted stale authority")
        recovered = inspect(f, "awaiting_activation")
        check(recovered["session"] != baseline["session"] and
              recovered["automation"]["guard"] == guard, "MQTT and reader epochs confused")

        # A delayed selection from before the process restart has a fresh ID
        # but the wrong guard. Prove the reader actually evaluated that ID.
        with f.lock:
            f.activation = uuid.uuid4().hex
        wait_for_polls(f)
        pending = inspect(f, "awaiting_activation")
        check(not f.running and [r for _, r in f.writes] == START,
              "automatic write before explicit reactivation")
        f.activate(pending)
        wait(lambda: f.running, "fresh guarded PV selection failed to restart")
        wait_for_polls(f)
        inspect(f, "charging")
        check([r for _, r in f.writes] == START * 2,
              "expected exactly one prepared Start per conscious selection")
    finally:
        f.close()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="evse-auto-recovery-") as temp:
        run(sys.argv[1], Path(temp))
    print("reader restart, MQTT reconnect and guarded PV recovery passed")
