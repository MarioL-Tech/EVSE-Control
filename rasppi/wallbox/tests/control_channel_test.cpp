// Pure, network-free tests, including the private JSON vocabulary/serializer.
// Build THIS translation unit, not control_channel.cpp a second time. Link the
// existing write_core.cpp, libmodbus, libmosquitto and Threads; no client is made.
// Explicit checks (not assert) remain active in Release/NDEBUG builds.
#include "../src/control_channel.cpp"

#include <cstdlib>
#include <iostream>
#include <limits>
#include <vector>

namespace {
unsigned checks = 0;
void check(bool condition, const char *description) {
    ++checks;
    if (!condition) {
        std::cerr << "control_channel_test: " << description << '\n';
        std::exit(EXIT_FAILURE);
    }
}
const std::string id = "0123456789abcdef0123456789abcdef";
const std::string session = "abcdef0123456789abcdef0123456789";
const std::string lease = "ffffffffffffffffffffffffffffffff";

std::string payload(const std::string &operation, const std::string &current,
                    const std::string &sid = session, const std::string &key = lease) {
    return "v1|" + id + "|" + sid + "|" + key + "|" + operation + "|" + current;
}
void rejected(const std::string &wire) {
    check(!wallbox::parse_control_payload(wire), "invalid wire rejected");
}
void contains(const std::string &body, const std::string &fragment) {
    check(body.find(fragment) != std::string::npos, "expected JSON field");
}
void parser_tests() {
    using namespace wallbox;
    const auto inspect = parse_control_payload(payload("inspect", "0", "-", "-"));
    check(inspect.has_value(), "inspect accepted");
    check(inspect->id == id && inspect->session == "-" && inspect->lease == "-", "inspect identity");
    check(inspect->operation == ControlOperation::Inspect && inspect->current_ma == 0, "inspect fields");
    check(inspect->deadline == WriteClock::time_point{}, "parser does not assign deadline");
    const auto diagnostic = parse_control_payload(payload("diagnose", "0", "-", "-"));
    check(diagnostic && diagnostic->operation == ControlOperation::Diagnose && read_only(diagnostic->operation)
          && diagnostic->session == "-" && diagnostic->lease == "-" && diagnostic->current_ma == 0,
          "diagnose requires no lease and is passive");
    rejected(payload("diagnose", "0", session, "-"));
    rejected(payload("diagnose", "0", "-", lease));
    rejected(payload("diagnose", "0"));
    for (const auto *operation : {"start", "set_current"}) {
        for (const auto current : {6000U, 6001U, 16000U, 31999U, 32000U}) {
            const auto request = parse_control_payload(payload(operation, std::to_string(current)));
            check(request.has_value(), "current bounds accepted");
            check(request->id == id && request->session == session && request->lease == lease, "command identity");
            check(request->current_ma == current && request->deadline == WriteClock::time_point{}, "typed current");
            check(std::string(control_operation_name(request->operation)) == operation, "typed operation");
        }
        for (const auto *current : {"0", "1", "5999", "32001", "4294967295", "4294967296",
                                   "18446744073709551616", "-6000", "+6000", "6000.0", "6e3",
                                   "06000", "00006000", "", " 6000", "6000 ", "6000\n", "6000\r",
                                   "\t6000", "6000|", "6\xC2\xA0" "000", "\xEF\xBC\x96" "000"})
            rejected(payload(operation, current));
        rejected(payload(operation, "6000", "-", lease));
        rejected(payload(operation, "6000", session, "-"));
    }
    const auto stop = parse_control_payload(payload("stop", "0"));
    check(stop && stop->operation == ControlOperation::Stop && stop->current_ma == 0, "stop accepted");
    for (const auto *current : {"1", "6000", "32000", "00", "000", "+0", "-0", "0\n", ""}) {
        rejected(payload("stop", current));
        rejected(payload("inspect", current, "-", "-"));
        rejected(payload("diagnose", current, "-", "-"));
    }
    rejected(payload("inspect", "0", session, "-"));
    rejected(payload("inspect", "0", "-", lease));
    rejected(payload("inspect", "0", session, lease));
    rejected(payload("stop", "0", "-", "-"));
    for (const auto *operation : {"", "START", "Inspect", "set-current", "restart", "unlock", "start\n", " start"})
        rejected(payload(operation, "6000"));
    for (const auto &bad : std::vector<std::string>{"", std::string(31, 'a'), std::string(33, 'a'),
             std::string(32, 'A'), std::string(32, 'g'), std::string(32, ' '), std::string(32, '\0'),
             "0123456789abcdef0123456789abcde\n", "0123456789abcdef0123456789abcde/"}) {
        rejected("v1|" + bad + "|-|-|inspect|0");
        rejected(payload("stop", "0", bad, lease));
        rejected(payload("stop", "0", session, bad));
    }
    const std::string valid = payload("inspect", "0", "-", "-");
    rejected("");
    rejected("v2" + valid.substr(2));
    rejected(valid.substr(3));
    rejected("|" + valid);
    rejected(valid + "|");
    rejected(valid + "|unused");
    rejected(valid + '\0');
    rejected(valid + "\n");
    rejected(valid + "\r\n");
    rejected(valid.substr(0, valid.size() - 1));
    rejected(std::string(161, 'a'));
    rejected(payload("start", std::string(60, '9')));
    auto embedded_null = payload("start", "6000");
    embedded_null[embedded_null.size() - 2] = '\0';
    rejected(embedded_null);
    check(std::string(control_operation_name(ControlOperation::Inspect)) == "inspect", "inspect name");
    check(std::string(control_operation_name(ControlOperation::SetCurrent)) == "set_current", "current name");
    check(std::string(control_operation_name(ControlOperation::Start)) == "start", "start name");
    check(std::string(control_operation_name(ControlOperation::Stop)) == "stop", "stop name");
    check(std::string(control_operation_name(static_cast<ControlOperation>(99))) == "invalid", "unknown enum name");
}
void decision_tests() {
    using namespace wallbox;
    using namespace wallbox::automation;
    Engine engine;
    Input i;
    i.bus_connected = true;
    i.now = i.sample_at = 100;
    i.utc = 1000;
    i.hardware_max_ma = i.installation_max_ma = 32000;
    i.hardware_expires = i.sample_expires = 120;
    i.sample.emplace();
    i.sample->plugged_in = true;
    i.sample->charging = false;
    i.sample->voltage_v = {230, 230, 230};
    i.sample->active_power_w = 1000;
    auto &s = i.sources.settings;
    s.valid = true; s.expires = 120;
    s.activation = id; s.revision = id + id;
    s.guard = i.activation_guard = session;
    s.mode = Mode::Pv; s.phases = 3; s.meter_includes_wallbox = true;
    s.pv.max_current_ma = 16000; s.pv.max_import_w = 200;
    s.pv.adjust_seconds = 3; s.pv.pause_seconds = 2; s.pv.resume_seconds = 5;
    i.sources.house = {true, 120, 999, -2940.5};
    check(!engine.step(i) && !engine.decision(), "startup has no target");
    s.activation = lease;
    for (double *expiry : {&s.expires, &i.sources.house.expires, &i.hardware_expires, &i.sample_expires}) {
        *expiry = 101;
        check(!engine.step(i) && engine.decision() && engine.decision()->expires == 101, "earliest original expiry");
        *expiry = 120;
    }
    auto d = *engine.decision();
    check(decision_json(d, 100.25, 1000.25) ==
          R"({"budget_w":4140,"max_import_w":200,"target_ma":6000,"remaining_ms":4750,"valid_for_ms":750,"reason":"current"})",
          "actual PV candidate and elapsed time, not a fresh delay");
    check(decision_json(d, 101, 1001) == "null" && decision_json(d, 100.25, 999) == "null", "expired or clock jump");
    i.now = 101; i.utc = 1001;
    check(!engine.step(i) && engine.decision()->candidate_due == 105, "same target preserves deadline");
    i.sources.house.power_w = -3630;
    check(!engine.step(i) && engine.decision()->target_ma == 7000 && engine.decision()->candidate_due == 106,
          "changed target starts its own countdown");
    contains(decision_json(*engine.decision(), 105.5, 1005.5), R"("remaining_ms":500,"valid_for_ms":500)");
    check(decision_json(*engine.decision(), 106, 1006) == "null", "no expired countdown");
    i.now = 106; i.utc = 1006;
    const auto start = engine.step(i);
    check(start && start->operation == Operation::Start && start->target_ma == 7000 && !engine.decision()->candidate_due,
          "passive reads do not delay Start");
    engine.complete(*start, {true, true});
    check(!engine.decision(), "ACK clears prior decision");
    i.sample_at = 106; i.sample->charging = true;
    check(!engine.step(i) && engine.status() == Status::Charging && !engine.decision()->candidate_due, "stable target");
    i.sources.house.power_w = 1200.25;
    check(!engine.step(i) && engine.status() == Status::Pausing, "pause candidate");
    check(decision_json(*engine.decision(), 106, 1006) ==
          R"({"budget_w":-1,"max_import_w":200,"target_ma":0,"remaining_ms":2000,"valid_for_ms":2000,"reason":"budget"})",
          "pause on insufficient budget");
    i.sources.house.valid = false;
    const auto stop = engine.step(i);
    check(stop && stop->operation == Operation::Stop && !engine.decision(), "protective Stop does not invent a target");
    engine.complete(*stop, {true, false});
    check(!engine.step(i) && !engine.decision(), "unknown outcome invalidates observation");
    s.activation = session; s.mode = Mode::Custom; s.custom = s.pv;
    s.custom.use_schedule = s.custom.pv_enabled = false;
    check(!engine.step(i) && engine.status() == Status::Adjusting, "custom without house");
    check(decision_json(*engine.decision(), 106, 1006) ==
          R"({"budget_w":null,"max_import_w":null,"target_ma":16000,"remaining_ms":3000,"valid_for_ms":3000,"reason":"current"})",
          "no synthetic budget");
    initialize_vienna_timezone();
    s.custom.use_schedule = true; s.custom.weekdays = {1}; s.custom.windows = {{0, 1}};
    s.custom.outside = Profile::Outside::Pause;
    check(!engine.step(i) && engine.status() == Status::Pausing, "closed custom window");
    contains(decision_json(*engine.decision(), 106, 1006), R"("reason":"schedule")");
    engine.manual_override();
    check(!engine.decision(), "manual override clears decision immediately");

    ControlReply reply;
    reply.status = "ok";
    reply.automation.emplace(); reply.automation->guard = session;
    auto request = *parse_control_payload(payload("inspect", "0", "-", "-"));
    const auto classic = serialize(request, reply, session, lease);
    check(classic.find("decision") == std::string::npos && classic == serialize(request, reply, session, lease, d),
          "legacy inspect omits decision even with an observation");
    request.id = "65767365646563300123456789abcdef";
    check(serialize(request, reply, session, lease, d).find("decision") == std::string::npos, "require full prefix");
    const auto marked = parse_control_payload("v1|65767365646563310123456789abcdef|-|-|inspect|0");
    check(marked.has_value(), "decision opt-in uses v1 inspect");
    request = *marked;
    contains(serialize(request, reply, session, lease), R"("decision":null)");
    for (const auto op : {ControlOperation::Diagnose, ControlOperation::SetCurrent, ControlOperation::Start, ControlOperation::Stop}) {
        request.operation = op;
        check(serialize(request, reply, session, {}, d).find("decision") == std::string::npos, "only inspect extends automation");
    }
}
void diagnostics_tests() {
    using namespace wallbox;
    const auto request = *parse_control_payload(payload("diagnose", "0", "-", "-"));
    ControlReply reply;
    contains(serialize(request, reply, session, {}), "\"diagnostics\":null");
    reply.status = "ok";
    reply.reason = "read_only_inspection";
    reply.diagnostics.emplace();
    auto body = serialize(request, reply, session, {});
    contains(body, "\"operation\":\"diagnose\",\"status\":\"ok\",\"reason\":\"read_only_inspection\"");
    contains(body, "\"lease\":null,\"fresh_for_seconds\":0,\"read_only\":true");
    contains(body, "\"write\":null,\"preparation\":null");
    contains(body, "\"diagnostics\":{\"timeout_s\":null,\"effective_ma\":null,\"requested_ma\":null,"
                   "\"source\":null,\"acknowledged\":null,\"age_s\":null}");
    const auto start = WriteClock::time_point{};
    auto &data = *reply.diagnostics;
    data.timeout_s = UINT16_MAX;
    data.effective_ma = UINT32_MAX;
    data.last = CurrentAttempt{6000, CurrentSource::Automation, false, start};
    check(diagnostics_json(data, start + std::chrono::milliseconds(2999)) ==
        "{\"timeout_s\":65535,\"effective_ma\":4294967295,\"requested_ma\":6000,"
        "\"source\":\"automation\",\"acknowledged\":false,\"age_s\":2}", "raw values and monotonic age");
    data.timeout_s = 0;
    data.effective_ma = 0;
    data.last = CurrentAttempt{32000, CurrentSource::Manual, true, start};
    contains(diagnostics_json(data, start), "\"timeout_s\":0,\"effective_ma\":0,\"requested_ma\":32000,"
             "\"source\":\"manual\",\"acknowledged\":true,\"age_s\":0");
    for (const auto op : {ControlOperation::Inspect, ControlOperation::SetCurrent, ControlOperation::Start, ControlOperation::Stop}) {
        auto other = request;
        other.operation = op;
        check(serialize(other, reply, session, {}).find("diagnostics") == std::string::npos, "existing schema unchanged");
    }
    reply.status = "busy";
    contains(serialize(request, reply, session, {}), "\"diagnostics\":null");
}
void json_tests() {
    using namespace wallbox;
    auto request = *parse_control_payload(payload("inspect", "0", "-", "-"));
    ControlReply reply;
    reply.status = "ok";
    reply.reason = "inspection_complete";
    reply.hardware_max_ma = 16000;
    reply.installation_max_ma = 16000;
    reply.firmware_raw = std::numeric_limits<std::uint32_t>::max();
    auto body = serialize(request, reply, session, lease);
    contains(body, "\"schema_version\":1");
    contains(body, "\"id\":\"" + id + "\"");
    contains(body, "\"operation\":\"inspect\"");
    contains(body, "\"session\":\"" + session + "\"");
    contains(body, "\"lease\":\"" + lease + "\"");
    contains(body, "\"fresh_for_seconds\":8");
    contains(body, "\"read_only\":true");
    contains(body, "\"minimum_ma\":6000,\"software_max_ma\":32000");
    contains(body, "\"effective_max_ma\":16000");
    contains(body, "\"firmware_raw\":4294967295");
    contains(body, "\"write\":null,\"preparation\":null");
    reply.installation_max_ma = 32000;
    reply.hardware_max_ma = 32000;
    contains(serialize(request, reply, session, {}), "\"effective_max_ma\":32000");
    reply.hardware_max_ma = 10000;
    contains(serialize(request, reply, session, {}), "\"effective_max_ma\":10000");
    for (const auto invalid : {0U, 5999U, 32001U, 4294967295U}) {
        reply.installation_max_ma = invalid;
        contains(serialize(request, reply, session, {}), "\"effective_max_ma\":null");
    }
    reply.installation_max_ma = 16000;
    for (const auto invalid : {0U, 5999U, 32001U, 63000U, 4294967295U}) {
        reply.hardware_max_ma = invalid;
        contains(serialize(request, reply, session, {}), "\"effective_max_ma\":null");
    }
    reply.hardware_max_ma.reset();
    contains(serialize(request, reply, session, {}), "\"effective_max_ma\":null");
    reply.installation_max_ma.reset();
    reply.firmware_raw.reset();
    reply.status = "untrusted\"host";
    reply.reason = "untrusted\"payload";
    body = serialize(request, reply, session, {});
    contains(body, "\"status\":\"unavailable\",\"reason\":\"reader_unavailable\"");
    contains(body, "\"lease\":null,\"fresh_for_seconds\":0");
    check(body.find("untrusted") == std::string::npos, "untrusted labels not serialized");
    request = *parse_control_payload(payload("start", "16000"));
    WriteResult outcome;
    outcome.status = WriteStatus::OutcomeUnknown;
    outcome.reason = "write_outcome_unknown";
    outcome.attempted = true;
    outcome.hardware_max_ma = 32000;
    outcome.effective_current_ma = 0;
    outcome.charging_state_raw = 0x8500;
    outcome.charging_observed = false;
    outcome.transport_errno = 12345;
    reply.write = outcome;
    outcome.status = WriteStatus::Acknowledged;
    outcome.reason = "protocol_ack_only";
    outcome.acknowledged = true;
    reply.preparation = outcome;
    body = serialize(request, reply, session, {});
    contains(body, "\"read_only\":false");
    contains(body, "\"status\":\"outcome_unknown\",\"reason\":\"write_outcome_unknown\"");
    contains(body, "\"attempted\":true,\"acknowledged\":false");
    contains(body, "\"status\":\"acknowledged\",\"reason\":\"protocol_ack_only\"");
    contains(body, "\"effective_current_ma\":0");
    contains(body, "\"charging_state_raw\":34048,\"charging_observed\":false");
    check(body.find("transport_errno") == std::string::npos && body.find(":12345") == std::string::npos,
          "transport details not exposed");
    reply.write->reason = "secret\"raw";
    reply.write->charging_observed.reset();
    body = serialize(request, reply, session, {});
    contains(body, "\"charging_observed\":null");
    check(body.find("secret") == std::string::npos, "write reason sanitized");
    check(body.size() <= 4096, "bounded JSON result");
    for (const auto status : {WriteStatus::Disabled, WriteStatus::InvalidRequest, WriteStatus::ExpiredNotSent,
             WriteStatus::CancelledNotSent, WriteStatus::WrongThread, WriteStatus::NotConnected,
             WriteStatus::PreflightFailedNotSent, WriteStatus::PreparationRequired, WriteStatus::RecoveryRequired,
             WriteStatus::Acknowledged, WriteStatus::RejectedByDevice, WriteStatus::OutcomeUnknown}) {
        const auto name = std::string(write_status_name(status));
        check(label(name, true) == name, "all WriteCore status labels preserved");
    }
    for (const auto *reason : {"inspection_complete", "reader_unavailable", "queue_full", "lease_capacity",
             "invalid_session", "invalid_lease", "deadline_elapsed", "invalid_request", "writes_disabled",
             "owner_thread_required", "new_session_required", "invalid_operation", "explicit_installation_limit_required",
             "invalid_current", "deadline_too_distant", "shutdown_requested", "connected_context_required",
             "unicast_rtu_context_required", "fresh_limit_ack_required", "cancelled_after_ack", "deadline_after_ack",
             "timeout_configuration_failed", "observation_read_failed", "invalid_hardware_limit", "above_hardware_limit",
             "active_wallbox_fault", "charging_state_unknown", "effective_limit_above_request", "write_outcome_unknown",
             "device_exception", "protocol_ack_only", "session_changed", "inspection_failed", "serial_unavailable",
             "inspection_read_failed", "hardware_read_failed", "modbus_unavailable", "read_only_inspection",
             "fresh_inspection_required"})
        check(label(reason) == reason, "trusted reason preserved");
    for (const auto *reason : {"", "UNKNOWN", "device_exception:private", "host.example", "ok\n", "\"", "\\"})
        check(label(reason) == "reader_unavailable", "unknown reason replaced");
}
} // namespace

int main() {
    parser_tests();
    decision_tests();
    diagnostics_tests();
    json_tests();
    std::cout << "control_channel_test: " << checks << " checks passed\n";
    return EXIT_SUCCESS;
}
