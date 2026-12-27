#include "automation.hpp"
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <ctime>
#include <mutex>

namespace wallbox::automation {
const char *status_name(Status s) noexcept {
    switch (s) {
#define S(a,b) case Status::a: return b
    S(AwaitingActivation,"awaiting_activation"); S(Manual,"manual");
    S(ManualOverride,"manual_override"); S(Frozen,"frozen");
    S(InvalidConfiguration,"invalid_configuration"); S(SourceUnavailable,"source_unavailable");
    S(ManualHandling,"manual_handling"); S(Unplugged,"unplugged");
    S(Adjusting,"adjusting"); S(Pausing,"pausing"); S(Resuming,"resuming");
    S(AwaitingStart,"awaiting_start"); S(AwaitingStop,"awaiting_stop");
    S(Charging,"charging"); S(VehicleFinished,"vehicle_finished");
#undef S
    }
    return "frozen";
}
void initialize_vienna_timezone() {
    static std::once_flag once;
    std::call_once(once, [] { setenv("TZ", "Europe/Vienna", 1); tzset(); });
}
bool schedule_contains(const Profile &p, double utc) {
    if (!std::isfinite(utc) || utc < 0 || utc > 4102444800.0) return false;
    const auto t = static_cast<time_t>(utc);
    tm local{};
    if (!localtime_r(&t, &local)) return false;
    const int day = local.tm_wday == 0 ? 7 : local.tm_wday;
    const int previous = day == 1 ? 7 : day - 1;
    const int minute = local.tm_hour * 60 + local.tm_min;
    auto has = [&](int d) { return std::find(p.weekdays.begin(), p.weekdays.end(), d) != p.weekdays.end(); };
    for (auto w : p.windows) {
        if (w.from < 0 || w.from > 1439 || w.to < 0 || w.to > 1439 || w.from == w.to) continue;
        if (w.from < w.to && has(day) && minute >= w.from && minute < w.to) return true;
        if (w.from > w.to && ((has(day) && minute >= w.from) || (has(previous) && minute < w.to))) return true;
    }
    return false;
}
namespace {
bool range(const std::optional<int> &v, int lo, int hi) { return v && *v >= lo && *v <= hi; }
bool valid_profile(const Profile &p, bool feedback) {
    return ((!feedback && !p.max_import_w) || range(p.max_import_w,0,100000)) && range(p.max_current_ma,6000,32000)
        && range(p.adjust_seconds,0,3600) && range(p.pause_seconds,0,3600) && range(p.resume_seconds,0,3600);
}
bool fresh(double expiry, double now) { return std::isfinite(expiry) && expiry > now; }
bool utc_valid(double utc) { return std::isfinite(utc) && utc>=0 && utc<=4102444800.0; }
bool epoch(const std::string &s) {
    return s.size()==32 && s.find_first_not_of("0123456789abcdef")==std::string::npos;
}
bool guard_matches(const Input &i) {
    return epoch(i.activation_guard) && i.activation_guard==i.sources.settings.guard;
}
bool valid_schedule(const Profile &p) {
    if (!p.use_schedule || !p.pv_enabled) return false;
    if (!*p.use_schedule) return true;
    if (p.weekdays.empty() || p.weekdays.size()>7 || p.windows.empty() || p.windows.size()>16 || p.outside==Profile::Outside::Unset) return false;
    for (int d:p.weekdays) if (d<1 || d>7) return false;
    for (auto w:p.windows) if (w.from<0 || w.from>1439 || w.to<0 || w.to>1439 || w.from==w.to) return false;
    return true;
}
bool outside_manual(const Settings &s,double utc) {
    return s.mode==Mode::Custom && s.custom.use_schedule.value_or(false) &&
        s.custom.outside==Profile::Outside::Manual && !schedule_contains(s.custom,utc);
}
}
bool action_is_current(const Action &a, const Input &i) noexcept {
    if (a.operation==Operation::Stop && a.clock_protection) {
        return std::isfinite(i.now) && std::isfinite(a.issued_at) && std::isfinite(a.deadline)
            && i.now>=a.issued_at && i.now<a.deadline && i.bus_connected;
    }
    const bool ticket=std::isfinite(i.now) && std::isfinite(a.issued_at) && std::isfinite(a.deadline)
        && i.now>=a.issued_at && i.now<a.deadline && utc_valid(i.utc) && utc_valid(a.issued_utc)
        && i.utc>=a.issued_utc && std::abs((i.utc-a.issued_utc)-(i.now-a.issued_at))<=2
        && i.bus_connected && !i.sources.clock_error;
    if (!ticket) return false;
    // A protective Stop needs no fresh measurement, house value or hardware cap.
    if (a.operation==Operation::Stop) return true;
    const bool context_ok=guard_matches(i) && a.guard==i.activation_guard
        && a.activation == i.sources.settings.activation && a.revision == i.sources.settings.revision
        && a.source_generation == i.sources.generation && !i.sources.clock_error
        && i.sample && std::isfinite(i.sample_at) && i.sample_at>=0 && i.sample_at<=i.now && fresh(i.sample_expires,i.now)
        && (i.sources.settings.valid && fresh(i.sources.settings.expires,i.now)
            && i.sample->plugged_in.value_or(false) && i.sample->charging.has_value() && i.sample->error_code==0
            && range(i.hardware_max_ma,6000,32000) && fresh(i.hardware_expires,i.now) && range(i.installation_max_ma,6000,32000)
            && a.target_ma>=6000 && a.target_ma<=std::min({32000,*i.hardware_max_ma,*i.installation_max_ma})
            && (!a.requires_house || (i.sources.house.valid && fresh(i.sources.house.expires,i.now)
                && std::isfinite(i.sources.house.power_w))));
    if (!context_ok) return false;
    const auto &s=i.sources.settings;
    const auto &p=s.mode==Mode::Pv?s.pv:s.custom;
    if (!range(p.max_current_ma,6000,32000) || a.target_ma>*p.max_current_ma) return false;
    if (s.mode==Mode::Custom && p.use_schedule.value_or(false) && !schedule_contains(p,i.utc)) return false;
    if (a.requires_house) {
        if (!range(s.phases,1,3) || !s.meter_includes_wallbox.has_value() || !range(p.max_import_w,0,100000)) return false;
        int count=0; double max_v=0;
        for (double v:i.sample->voltage_v) if(std::isfinite(v) && v>=150 && v<=300) { ++count; max_v=std::max(max_v,v); }
        if (count<*s.phases) return false;
        const double budget=*p.max_import_w-i.sources.house.power_w+(*s.meter_includes_wallbox?i.sample->active_power_w:0.0);
        if (!std::isfinite(budget) || budget<(*s.phases*max_v)*(a.target_ma/1000.0)) return false;
    }
    return true;
}
void Engine::clear_release() noexcept {
    start_wait_=stop_wait_=observed_running_=false;
    ack_target_.reset(); limit_recovery_=LimitRecovery::None;
}
void Engine::observe_lifecycle(const Telemetry &v,double sample_at) noexcept {
    if ((start_wait_ || stop_wait_ || limit_recovery_!=LimitRecovery::None) && sample_at<=command_sample_at_) return;
    if (v.plugged_in && !*v.plugged_in) { clear_release(); finished_=false; return; }
    if (!v.charging) return;
    if (*v.charging) { observed_running_=true; start_wait_=false; }
    else if (stop_wait_ || observed_running_) {
        finished_=!stop_wait_; clear_release();
    } // False alone cannot revoke a Start before the first running observation.
}
void Engine::reset_activation(const Settings &s) {
    activation_=s.activation; revision_=s.revision; mode_=s.mode; armed_=s.mode!=Mode::Manual;
    // A new automatic plan restarts its timers, not the physical session. A
    // deliberate activation may restart after an observed vehicle finish.
    if (!armed_) clear_release();
    frozen_=limit_recovery_!=LimitRecovery::None;
    manual_=finished_=false; candidate_.reset();
}
void Engine::manual_override() noexcept {
    decision_.reset();
    manual_=true; clear_release(); candidate_.reset(); status_=Status::ManualOverride;
}
void Engine::consume_pending_activation(const Settings &s) {
    if (pending_ && s.activation!=pending_->activation) pending_->limit_protection=false;
    if (!pending_ || !epoch(s.activation) || s.activation==pending_->activation ||
        std::find(consumed_activations_.begin(),consumed_activations_.end(),s.activation)!=consumed_activations_.end()) return;
    if (consumed_activations_.size()==64) { nonce_overflow_=frozen_=true; return; }
    consumed_activations_.push_back(s.activation);
    frozen_=true; // mode changes during IO require a genuinely later activation
}
// Only a new, causally valid choice can withdraw a protective Stop. Query
// before recording the nonce, both at the poll and at the final IO gate.
bool Engine::fresh_manual_choice(const Input &i) const noexcept {
    const auto &s=i.sources.settings;
    return s.mode==Mode::Manual && s.valid && fresh(s.expires,i.now) && guard_matches(i) &&
        epoch(s.activation) && s.activation!=activation_ && !nonce_overflow_ &&
        std::find(seen_activations_.begin(),seen_activations_.end(),s.activation)==seen_activations_.end() &&
        std::find(consumed_activations_.begin(),consumed_activations_.end(),s.activation)==consumed_activations_.end();
}
bool Engine::accepts(const Action &a,const Input &i) noexcept {
    const bool takeover=pending_ && fresh_manual_choice(i);
    consume_pending_activation(i.sources.settings);
    if (takeover) {
        manual_=true;
        clear_release(); // late completions cannot reclaim automatic ownership
    }
    const bool clock_ok=std::isfinite(i.now) && utc_valid(i.utc) && (!have_clock_ ||
        (i.now>=last_now_ && i.utc>=last_utc_ && std::abs((i.utc-last_utc_)-(i.now-last_now_))<=2));
    if (!clock_ok || i.sources.clock_error || !i.bus_connected) frozen_=true;
    // Include even a brief return to the original time line during a
    // protective Stop. Only a later poll can establish a new reference.
    if (pending_ && pending_->serial==a.serial && (!clock_ok || i.sources.clock_error || clock_recovery_)) {
        if (std::isfinite(i.now) && i.now>=last_now_ && utc_valid(i.utc))
            clock_recovery_=std::make_pair(i.now,i.utc);
        else clock_recovery_.reset();
    }
    if (a.operation==Operation::Stop && a.clock_protection) {
        if (!pending_ || pending_->serial!=a.serial || !pending_->clock_protection) return false;
        if (!manual_ && action_is_current(*pending_,i)) return true;
        pending_->clock_protection=false; // A rejected Stop cannot wait for bus or time recovery.
        return false;
    }
    if (a.operation==Operation::Stop && a.limit_protection) {
        if (!pending_ || pending_->serial!=a.serial || !pending_->limit_protection) return false;
        if (!manual_ && clock_ok && a.activation==i.sources.settings.activation &&
            !outside_manual(i.sources.settings,i.utc) && action_is_current(a,i)) return true;
        pending_->limit_protection=false; // Never revive a refused one-shot on a later check.
        return false;
    }
    // The HTTP plan can change while the owner is in preflight, without a
    // subsequent step() before this gate. Apply the same save-is-not-an-
    // activation rule here, including for ordinary Stop tickets.
    const auto &s=i.sources.settings;
    if (armed_ && s.valid && fresh(s.expires,i.now) &&
        (s.revision!=revision_ || s.mode!=mode_)) frozen_=true;
    return pending_ && pending_->serial==a.serial && !manual_ && !frozen_ && clock_ok && action_is_current(a,i);
}
std::optional<Action> Engine::issue(Operation op,int ma,const Input &i) {
    Action a; a.operation=op; a.target_ma=ma; a.serial=++serial_;
    a.source_generation=i.sources.generation; a.activation=i.sources.settings.activation;
    a.revision=i.sources.settings.revision; a.deadline=i.now+3;
    a.guard=i.activation_guard; a.issued_at=i.now; a.issued_utc=i.utc;
    a.requires_house=op!=Operation::Stop && (i.sources.settings.mode==Mode::Pv || i.sources.settings.custom.pv_enabled.value_or(true));
    // The last accepted target may exceed the effective limit under internal
    // load management. Either it or a higher observed limit proves a reduction
    // was requested; neither proves that this new request took effect.
    pending_reduction_=op==Operation::SetCurrent &&
        ((ack_target_ && ma<*ack_target_) || (i.sample && i.sample->current_limit_a>ma/1000.0));
    command_sample_at_=i.sample_at;
    pending_=a; candidate_.reset(); return a;
}
void Engine::complete(const Action &a, Outcome result) {
    if (!pending_ || pending_->serial!=a.serial) return;
    decision_.reset();
    const auto completed=*pending_;
    pending_.reset();
    if (!result.acknowledged) {
        if (result.attempted) {
            frozen_=true; status_=Status::Frozen;
            if (!manual_ && pending_reduction_ && result.set_current_ack_without_verified_limit)
                limit_recovery_=LimitRecovery::OfferStop;
            else if (completed.operation==Operation::SetCurrent)
                ack_target_.reset(); // an uncertain FC16 may have replaced the old setpoint
        }
        return;
    }
    if (manual_) return; // An in-flight completion cannot reclaim manual ownership.
    if (completed.operation==Operation::Stop) { stop_wait_=true; start_wait_=false; }
    else { ack_target_=completed.target_ma; if(completed.operation==Operation::Start) start_wait_=true; }
}
std::optional<Action> Engine::step(const Input &i) {
    decision_.reset();
    const auto &s=i.sources.settings;
    const bool takeover=fresh_manual_choice(i);
    consume_pending_activation(s);
    bool clock_ok=std::isfinite(i.now) && i.now>=0 && utc_valid(i.utc) && !i.sources.clock_error && (!have_clock_ ||
        (i.now>=last_now_ && i.utc>=last_utc_ && std::abs((i.utc-last_utc_)-(i.now-last_now_))<=2));
    // A corrected system clock may establish a new reference only while frozen,
    // from two separate coherent finite observations. This never clears the
    // freeze or reuses a nonce consumed during the fault.
    // HTTP keeps its error latched until the activation changes. Track local
    // time while waiting, but never authorize or install a reference under the latch.
    const bool usable_time=std::isfinite(i.now) && i.now>=last_now_ && utc_valid(i.utc);
    if (frozen_ && clock_recovery_) {
        // Returning to the original time line may itself be another jump.
        clock_ok=usable_time && !i.sources.clock_error && i.now>clock_recovery_->first &&
            i.utc>=clock_recovery_->second &&
            std::abs((i.utc-clock_recovery_->second)-(i.now-clock_recovery_->first))<=2;
    }
    if (!clock_ok && usable_time) clock_recovery_=std::make_pair(i.now,i.utc);
    else clock_recovery_.reset();
    const bool clock_stop=!clock_ok && !frozen_ && armed_ && !manual_ && !takeover && !pending_ && !stop_wait_ &&
        (observed_running_ || start_wait_) && i.bus_connected && std::isfinite(i.now) && i.now>=last_now_;
    // Invalid observations must never poison the reference used by later gates.
    if (clock_ok) { last_now_=i.now; last_utc_=i.utc; have_clock_=true; }
    const bool sample_ok=i.bus_connected && i.sample && std::isfinite(i.sample_at) && i.sample_at>=0 && i.sample_at<=i.now && fresh(i.sample_expires,i.now);
    const auto *v=sample_ok?&*i.sample:nullptr;
    if (s.valid && fresh(s.expires,i.now) && !s.activation.empty()) {
        const bool seen=std::find(seen_activations_.begin(),seen_activations_.end(),s.activation)!=seen_activations_.end();
        if (!seen) {
            if (seen_activations_.size()>=4096) { nonce_overflow_=frozen_=true; }
            else seen_activations_.push_back(s.activation);
        }
        if (!baseline_) { baseline_=true; activation_=s.activation; revision_=s.revision; mode_=s.mode; }
        // Consume a nonce seen while IO is outstanding, but retain the exact
        // action until complete(). It cannot rearm after a late unknown result.
        else if (pending_) { activation_=s.activation; }
        else if (s.activation!=activation_) {
            const bool consumed=std::find(consumed_activations_.begin(),consumed_activations_.end(),s.activation)!=consumed_activations_.end();
            if (!seen && !consumed && !nonce_overflow_ && guard_matches(i) && clock_ok && i.bus_connected) {
                reset_activation(s);
            }
            else { activation_=s.activation; if(seen || consumed || nonce_overflow_) frozen_=true; } // not deferred
        }
        else if (armed_ && (s.revision!=revision_ || s.mode!=mode_)) frozen_=true; // saving never activates
    }
    if (!clock_ok || !i.bus_connected) frozen_=true;
    if (takeover && (!clock_ok || pending_)) {
        manual_=true;
        clear_release();
    }
    if (pending_ && pending_->clock_protection && (manual_ || takeover || !action_is_current(*pending_,i)))
        pending_->clock_protection=false;
    if (pending_ && pending_->limit_protection && (!clock_ok || !action_is_current(*pending_,i) || outside_manual(s,i.utc)))
        pending_->limit_protection=false;
    if (clock_ok && v && armed_ && !manual_ && !pending_) observe_lifecycle(*v,i.sample_at);
    if (clock_stop) {
        status_=Status::Frozen;
        auto stop=issue(Operation::Stop,0,i);
        stop->clock_protection=true; pending_->clock_protection=true;
        return stop;
    }
    if (limit_recovery_==LimitRecovery::OfferStop) {
        // Exactly one opportunity on the next decision; never queue for a
        // reconnect, never fall through to another current write. If unused
        // or unsuccessful, manual recovery remains available.
        limit_recovery_=LimitRecovery::ManualRecovery;
        if (clock_ok && i.bus_connected && !nonce_overflow_ && !manual_ && !pending_ &&
            !outside_manual(s,i.utc) && (start_wait_ || observed_running_) && !stop_wait_) {
            status_=Status::Frozen;
            auto stop=issue(Operation::Stop,0,i);
            stop->limit_protection=true; pending_->limit_protection=true;
            return stop;
        }
    }
    if (frozen_) { status_=Status::Frozen; return {}; }
    if (manual_) { status_=Status::ManualOverride; return {}; }
    if (!armed_) { status_=baseline_ && s.mode==Mode::Manual?Status::Manual:Status::AwaitingActivation; return {}; }
    if (pending_) return {};
    if (v && v->plugged_in && !*v->plugged_in) {
        candidate_.reset(); status_=Status::Unplugged; return {};
    }
    const auto &p=s.mode==Mode::Pv?s.pv:s.custom;
    bool feedback=s.mode==Mode::Pv || p.pv_enabled.value_or(true);
    bool config_ok=valid_profile(p,feedback) && range(s.phases,1,3) && (!feedback || s.meter_includes_wallbox.has_value())
        && range(i.installation_max_ma,6000,32000)
        && (s.mode!=Mode::Custom || valid_schedule(p));
    bool outside=s.mode==Mode::Custom && p.use_schedule.value_or(false) && !schedule_contains(p,i.utc);
    if (s.valid && fresh(s.expires,i.now) && config_ok && outside && p.outside==Profile::Outside::Manual) {
        candidate_.reset(); status_=Status::ManualHandling; return {};
    }
    bool sources_ok=s.valid && fresh(s.expires,i.now) && guard_matches(i) && config_ok && v && v->plugged_in.value_or(false)
        && v->charging.has_value() && v->error_code==0 && range(i.hardware_max_ma,6000,32000) && fresh(i.hardware_expires,i.now);
    double per_amp=0, budget=0;
    if (sources_ok && feedback) {
        int count=0; double max_v=0;
        for (double voltage:v->voltage_v) if(std::isfinite(voltage) && voltage>=150 && voltage<=300) { ++count; max_v=std::max(max_v,voltage); }
        sources_ok=count>=*s.phases && i.sources.house.valid && fresh(i.sources.house.expires,i.now) && std::isfinite(i.sources.house.power_w);
        per_amp=*s.phases*max_v;
        if (sources_ok) {
            budget=*p.max_import_w-i.sources.house.power_w+(*s.meter_includes_wallbox?v->active_power_w:0.0);
            sources_ok=std::isfinite(budget);
        }
    }
    if (!sources_ok) {
        candidate_.reset(); status_=config_ok?Status::SourceUnavailable:Status::InvalidConfiguration;
        if ((observed_running_ || start_wait_ || (v && v->charging.value_or(false))) && !stop_wait_)
            return issue(Operation::Stop,0,i);
        return {};
    }
    if (stop_wait_) { status_=Status::AwaitingStop; return {}; }
    int target=std::min({*p.max_current_ma,*i.installation_max_ma,*i.hardware_max_ma,32000});
    target=(target/1000)*1000;
    if (feedback) {
        double amps=std::floor(budget/per_amp);
        target=amps<6?0:std::min(target,static_cast<int>(std::min(amps,32.0))*1000);
    }
    if (outside) target=0;
    if (target<6000) target=0;
    // Record only a target actually calculated with all required sources.
    // Do not infer one from a protective Stop, a status or a previous ACK.
    decision_=Decision{std::nullopt,std::nullopt,target,i.now,i.utc,
        std::min({i.now+10,s.expires,i.sample_expires,i.hardware_expires}),std::nullopt,
        outside ? Decision::Reason::Schedule : target ? Decision::Reason::Current : Decision::Reason::Budget};
    if (feedback) {
        decision_->budget_w=budget;
        decision_->max_import_w=p.max_import_w;
        decision_->expires=std::min(decision_->expires,i.sources.house.expires);
    }
    if (s.mode==Mode::Custom && p.use_schedule.value_or(false))
        decision_->expires=std::min(decision_->expires,i.now+(60-std::fmod(i.utc,60)));
    const bool charging=*v->charging;
    // An acknowledged Start is an outstanding authorization even if the EV
    // has not drawn current yet. Keep checking PV budget and window. Never
    // start twice or raise that authorization while feedback is outstanding.
    if (start_wait_ && target && (!ack_target_ || target>=*ack_target_)) {
        candidate_.reset(); status_=Status::AwaitingStart; return {};
    }
    const bool needs_start=!charging && !start_wait_;
    if (!target && needs_start) { candidate_.reset(); status_=Status::Pausing; return {}; }
    if (target && finished_ && !charging) { status_=Status::VehicleFinished; return {}; }
    if (target && charging && ack_target_ && target==*ack_target_) { candidate_.reset(); status_=Status::Charging; return {}; }
    if (!candidate_ || *candidate_!=target) { candidate_=target; candidate_since_=i.now; }
    const int delay=!target?*p.pause_seconds:(needs_start?*p.resume_seconds:*p.adjust_seconds);
    status_=!target?Status::Pausing:(needs_start?Status::Resuming:Status::Adjusting);
    if (i.now-candidate_since_<delay) {
        decision_->candidate_due=candidate_since_+delay;
        return {};
    }
    if (!target) return issue(Operation::Stop,0,i);
    if (needs_start) return issue(Operation::Start,target,i);
    return issue(Operation::SetCurrent,target,i);
}
} // namespace wallbox::automation
