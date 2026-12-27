#include "automation.hpp"
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>

using namespace wallbox::automation;

namespace {
constexpr int hour = 3600, day = 24 * hour, days = 35;
// Monday 2026-10-26 00:00 Vienna, five complete weeks in CET.
constexpr int epoch = 1792969200;
using S = Status;
using Op = Operation;

// One engine, one monotonic timeline. The script supplies observations and
// expected transitions independently of tickets, ACKs and production calendar.
class Month {
    Engine engine;
    Input in;
    int t = 0, nonce = 0, unknown = 0, clock_stops = 0;
    std::uint64_t serial = 0;
    bool hold_house = false;

    void check(bool ok, const char *message) const {
        if (!ok) throw std::runtime_error("t=" + std::to_string(t) + ": " + message);
    }
    std::string id() {
        const auto n = std::to_string(++nonce);
        return std::string(32 - n.size(), '0') + n;
    }
    void activate(Mode mode) {
        auto &s = in.sources.settings;
        s.mode = mode;
        s.activation = id();
        s.guard = in.activation_guard;
    }
    void measured(int amps) {
        in.sample->charging = amps != 0;
        in.sample->current_limit_a = amps;
        in.sample->active_power_w = amps * 690;
    }
    std::optional<Action> poll(S state, int target, int due = -1) {
        in.now = t;
        in.utc = epoch + t;
        in.sources.settings.expires = t + 30;
        if (in.bus_connected) {
            in.sample_at = t;
            in.sample_expires = t + 8;
            in.hardware_expires = t + 30;
        }
        if (!hold_house) {
            in.sources.house.fetched_at = in.utc;
            in.sources.house.expires = t + 6;
        }
        ++in.sources.generation;
        auto a = engine.step(in);
        if (engine.status() != state)
            throw std::runtime_error("t=" + std::to_string(t) + ": expected " + status_name(state) +
                                     ", got " + status_name(engine.status()));
        const auto d = engine.decision();
        check(d.has_value() == (target >= 0), "unexpected/missing decision");
        if (d) {
            const bool pv = in.sources.settings.mode == Mode::Pv;
            const bool scheduled = !pv && *in.sources.settings.custom.use_schedule;
            const int ttl = scheduled ? std::min(8, 60 - t % 60) :
                            hold_house ? 10 * hour - t % day : pv ? 6 : 8;
            check(d->observed_at == t && d->utc == epoch + t && d->expires == t + ttl,
                  "wrong observation or decision expiry");
            check(d->target_ma == target, "wrong decision target");
            check(d->candidate_due == (due < 0 ? std::optional<double>{} : std::optional<double>{due}),
                  "candidate deadline moved or missing");
        }
        return a;
    }
    // End exclusive. Check silence on *every* second, including due - 1.
    void until(int end, S state, int target = -1, int due = -1) {
        check(end > t, "empty interval");
        for (; t < end; ++t) check(!poll(state, target, due), "unexpected command");
    }
    Action issue(S state, Op op, int ma, int delay, bool clock = false) {
        const int expected = state == S::SourceUnavailable || clock ? -1 : ma;
        const int due = t + delay;
        if (delay) until(due, state, expected, due);
        auto a = poll(state, expected);
        check(a && a->operation == op && a->target_ma == ma, "missing/wrong command at deadline");
        check(a->serial == ++serial && a->issued_at == due && a->issued_utc == epoch + due &&
              a->deadline == due + 3 && a->clock_protection == clock && !a->limit_protection,
              "wrong ticket");
        check(engine.accepts(*a, in), "rejected current ticket");
        // Probe the future without advancing or mutating the live engine.
        auto probe = engine;
        auto gate = in;
        gate.now += 2.999; gate.utc += 2.999;
        check(probe.accepts(*a, gate), "ticket expired early");
        gate.now = due + 3; gate.utc = epoch + due + 3;
        check(!probe.accepts(*a, gate), "ticket survived deadline");
        ++t;
        return *a;
    }
    void ack(const Action &a) {
        engine.complete(a, {true, true});
        check(!engine.accepts(a, in), "completed ticket still accepted");
    }
    void start(int ma) {
        ack(issue(S::Resuming, Op::Start, ma, 11));
        until(t + 4, S::AwaitingStart, ma);
        measured(ma / 1000);
    }
    void pause() {
        ack(issue(S::Pausing, Op::Stop, 0, 9));
        until(t + 3, S::AwaitingStop);
        measured(0);
    }
    void run_day(int n) {
        const int base = n * day;
        auto &s = in.sources.settings;
        auto &house = in.sources.house;
        // 22:00–01:00 belongs to the starting weekday, including Friday night.
        if (n) {
            if ((n - 1) % 7 < 5) {
                until(base + hour, S::Charging, 10000);
                pause();
            }
            until(base + 6 * hour, S::Pausing, 0);
            activate(Mode::Manual);
        }
        until(base + 7 * hour, S::Manual);
        house.valid = true;
        house.power_w = -5520; // synthetic meter excludes EV; 3 x 230 V
        activate(Mode::Pv);
        start(8000);
        until(base + 9 * hour, S::Charging, 8000);
        house.power_w = -10000 - 10 * n; // capped by installation, not profile
        ack(issue(S::Adjusting, Op::SetCurrent, 12000, 7));
        measured(12);
        until(base + 10 * hour - 5, S::Charging, 12000);
        hold_house = true; // last publication 09:59:54, expires at 10:00:00
        until(base + 10 * hour, S::Charging, 12000);
        ack(issue(S::SourceUnavailable, Op::Stop, 0, 0));
        measured(0);
        until(base + 10 * hour + 30, S::SourceUnavailable);
        hold_house = false;
        start(12000);
        until(base + 11 * hour, S::Charging, 12000);

        // The reduction loses its reply. A plan seen during I/O cannot rearm,
        // and a late success must not consume the next outstanding ticket.
        house.power_w = -4140;
        const auto lost = issue(S::Adjusting, Op::SetCurrent, 6000, 7);
        activate(Mode::Pv);
        until(t + 3, S::Frozen);
        engine.complete(lost, {true, false});
        ++unknown;
        until(base + 12 * hour, S::Frozen);
        activate(Mode::Pv);
        const auto fresh = issue(S::Adjusting, Op::SetCurrent, 6000, 7);
        engine.complete(lost, {true, true});
        check(engine.accepts(fresh, in), "late completion displaced new ticket");
        ack(fresh);
        measured(6);
        until(base + 13 * hour, S::Charging, 6000);
        engine.manual_override();
        in.activation_guard = id();
        measured(0);
        house.power_w = -6900;
        until(t + 60, S::ManualOverride);
        s.activation = id(); // delayed request with the old guard
        until(t + 60, S::ManualOverride);
        s.guard = in.activation_guard;
        until(base + 14 * hour, S::ManualOverride);
        activate(Mode::Pv);
        start(10000);
        until(base + 15 * hour, S::Charging, 10000);
        if (n % 2 == 0) {
            in.sources.clock_error = true;
            ack(issue(S::Frozen, Op::Stop, 0, 0, true));
            ++clock_stops;
            measured(0);
        } else {
            in.bus_connected = false;
        }
        until(base + 15 * hour + 60, S::Frozen);
        in.bus_connected = true;
        in.sources.clock_error = false;
        until(base + 16 * hour, S::Frozen);
        activate(Mode::Manual);
        until(t + 60, S::Manual); // even if charging continued across bus loss
        measured(0);
        until(base + 18 * hour, S::Manual);

        house.valid = false;
        s.custom.use_schedule = false;
        s.revision = std::string(64, 'b');
        activate(Mode::Custom);
        start(10000);
        until(base + 20 * hour, S::Charging, 10000);
        s.custom.use_schedule = true;
        s.revision = std::string(64, 'c');
        activate(Mode::Custom);
        pause();
        if (n % 7 < 5) {
            until(base + 22 * hour, S::Pausing, 0);
            start(10000);
        }
        until(base + day, n % 7 < 5 ? S::Charging : S::Pausing, n % 7 < 5 ? 10000 : 0);
    }
public:
    void run() {
        initialize_vienna_timezone();
        in.bus_connected = true;
        in.hardware_max_ma = 16000;
        in.installation_max_ma = 12000;
        in.sample.emplace();
        in.sample->plugged_in = true;
        in.sample->voltage_v = {230, 230, 230};
        measured(0);
        auto &s = in.sources.settings;
        s.valid = true;
        s.phases = 3;
        s.meter_includes_wallbox = false;
        s.revision = std::string(64, 'a');
        in.activation_guard = id();
        activate(Mode::Manual);
        s.pv.max_import_w = 0;
        s.pv.max_current_ma = 16000;
        s.pv.adjust_seconds = 7;
        s.pv.pause_seconds = 9;
        s.pv.resume_seconds = 11;
        s.custom = s.pv;
        s.custom.max_import_w.reset();
        s.custom.max_current_ma = 10500;
        s.custom.pv_enabled = false;
        s.custom.use_schedule = false;
        s.custom.weekdays = {1, 2, 3, 4, 5};
        s.custom.windows = {{22 * 60, 60}};
        s.custom.outside = Profile::Outside::Pause;
        for (int n = 0; n < days; ++n) run_day(n);
        check(t == days * day && unknown == 35 && clock_stops == 18 && serial == 35 * 9 + 25 * 2 + 18,
              "incomplete endurance trace");
        std::cout << "automation endurance: " << days << " simulated days, " << t << " polls, "
                  << serial << " tickets, " << unknown << " unknown replies, " << clock_stops
                  << " clock stops\n";
    }
};
} // namespace

int main() {
    try { Month{}.run(); }
    catch (const std::exception &e) { std::cerr << e.what() << '\n'; return 1; }
}
