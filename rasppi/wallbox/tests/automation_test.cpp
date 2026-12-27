#include "automation.hpp"
#include "automation_http.hpp"
#include <array>
#include <chrono>
#include <ctime>
#include <cstdlib>
#include <iostream>
#include <iterator>
#include <limits>
#include <stdexcept>
#include <thread>

using namespace wallbox;
using namespace wallbox::automation;
// Do NOT use assert: all checks remain active in Release builds.
void check(bool yes,const char *why) { if(!yes) throw std::runtime_error(why); }
Profile profile() {
    Profile p; p.max_import_w=0; p.max_current_ma=32000; p.adjust_seconds=0;
    p.pause_seconds=0; p.resume_seconds=0; p.use_schedule=false; p.pv_enabled=false; return p;
}
Input input() {
    Input i; i.now=100; i.sample_at=100; i.utc=1793383200; i.bus_connected=true;
    i.sample_expires=i.hardware_expires=10000; i.installation_max_ma=32000; i.hardware_max_ma=32000;
    Telemetry v{}; v.plugged_in=true; v.charging=false; v.voltage_v={230,240,235}; v.active_power_w=0;
    i.sample=v; i.sources.settings.valid=true; i.sources.settings.expires=10000;
    i.sources.settings.revision=std::string(64,'a'); i.sources.settings.activation=std::string(32,'a');
    i.activation_guard=i.sources.settings.guard=std::string(32,'1');
    i.sources.settings.mode=Mode::Pv; i.sources.settings.pv=profile(); i.sources.settings.custom=profile();
    i.sources.settings.phases=3; i.sources.settings.meter_includes_wallbox=false;
    i.sources.house={true,10000,1793383199,-7200}; return i;
}
void tick(Input &i,double seconds=1) { i.now+=seconds; i.utc+=seconds; i.sample_at=i.now; }
void arm_next_poll(Engine &e,Input &i,double seconds) {
    check(!e.step(i),"boot must not activate");
    i.sources.settings.activation=std::string(32,'b'); tick(i,seconds);
}
void activate(Engine &e,Input &i) {
    arm_next_poll(e,i,1);
    // Observe the explicit activation before a case tests a later override,
    // save or clock failure. Account for the initial ticket without any IO.
    if (auto initial=e.step(i)) e.complete(*initial,{false,false});
}
Action need(Engine &e,Input &i,Operation op,int ma=0,int line=__builtin_LINE()) {
    auto a=e.step(i);
    if (!a) throw std::runtime_error("missing action at test line " + std::to_string(line) +
                                     ": " + status_name(e.status()));
    check(a->operation==op,"wrong operation");
    check(a->target_ma==ma,"wrong target"); return *a;
}
void release_across_activations() {
    // Exercise new IDs both within a mode and crossing either direction.
    for (Mode from : {Mode::Pv,Mode::Custom}) for (Mode to : {Mode::Pv,Mode::Custom})
    for (int amps : {0,8,10,12}) {
        Engine e; auto i=input(); auto &s=i.sources.settings;
        s.custom.pv_enabled=true; s.mode=from; activate(e,i);
        auto start=need(e,i,Operation::Start,10000); e.complete(start,{true,true});
        s.mode=to; s.activation=std::string(32,'c'); s.revision=std::string(64,'d');
        i.sources.house.power_w=-720*amps; tick(i);
        if (amps==0) {
            auto stop=need(e,i,Operation::Stop); e.complete(stop,{true,true});
            s.activation=std::string(32,'d'); i.sources.house.power_w=-7200;
            check(!e.step(i) && e.status()==Status::AwaitingStop,"new ID cannot consume pre-Stop false");
            tick(i); i.sample->charging=true;
            check(!e.step(i) && e.status()==Status::AwaitingStop,"late charging does not cancel Stop wait");
            tick(i); i.sample->charging=false; need(e,i,Operation::Start,10000);
        } else {
            if (amps<10) {
                auto lower=need(e,i,Operation::SetCurrent,8000); e.complete(lower,{true,true});
                // The next activation cannot raise the now lower pending target.
                s.activation=std::string(32,'d'); i.sources.house.power_w=-7200; tick(i);
            }
            check(!e.step(i) && e.status()==Status::AwaitingStart,"activation neither repeats nor raises outstanding Start");
            tick(i); i.sample->charging=true;
            if (amps==10) check(!e.step(i) && e.status()==Status::Charging,"matching running target needs no write");
            else need(e,i,Operation::SetCurrent,amps<10?10000:amps*1000);
        }
    }
    for (bool manual_command : {false,true}) {
        Engine e; auto i=input(); auto &s=i.sources.settings; activate(e,i);
        e.complete(need(e,i,Operation::Start,10000),{true,true});
        if (manual_command) { e.manual_override(); i.activation_guard=s.guard=std::string(32,'2'); }
        else { s.mode=Mode::Manual; s.activation=std::string(32,'c'); }
        tick(i); check(!e.step(i) && e.status()==(manual_command?Status::ManualOverride:Status::Manual),
                        "explicit manual takeover neither stops nor retains automatic ownership");
        s.mode=Mode::Pv; s.activation=std::string(32,'d'); tick(i); need(e,i,Operation::Start,10000);
    }
    { Engine e; auto i=input(); activate(e,i); e.complete(need(e,i,Operation::Start,10000),{true,true});
      tick(i); i.sample->charging=true; check(!e.step(i),"fresh charging");
      tick(i); i.sample->charging=false; check(!e.step(i) && e.status()==Status::VehicleFinished,"observed end blocks auto restart");
      i.sources.settings.activation=std::string(32,'c'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); e.complete(need(e,i,Operation::Start,10000),{true,true});
      auto &s=i.sources.settings; s.activation=std::string(32,'c'); s.mode=Mode::Custom;
      s.custom.use_schedule=true; s.custom.weekdays={1}; s.custom.windows={{0,1}}; s.custom.outside=Profile::Outside::Manual;
      tick(i); check(!e.step(i) && e.status()==Status::ManualHandling,"outside-manual window suspends commands");
      s.activation=std::string(32,'d'); s.mode=Mode::Pv; i.sources.house.power_w=0; tick(i);
      need(e,i,Operation::Stop); } // suspending a schedule did not transfer ownership
    { Engine e; auto i=input(); activate(e,i); auto start=need(e,i,Operation::Start,10000);
      i.sources.settings.activation=std::string(32,'c'); tick(i); check(!e.step(i),"in-flight activation is quarantined");
      e.complete(start,{true,true}); tick(i); check(!e.step(i) && e.status()==Status::Frozen,"late ACK cannot arm quarantined ID");
      i.sources.settings.activation=std::string(32,'d'); tick(i);
      check(!e.step(i) && e.status()==Status::AwaitingStart,"later activation retains late ACK release"); }
}
void missing_reduction_readback() {
    for (bool running : {false,true}) for(int outcome=0;outcome<7;++outcome) {
        Engine e; auto i=input(); activate(e,i); e.complete(need(e,i,Operation::Start,10000),{true,true});
        i.sample->charging=running; i.sources.house.power_w=-5760; tick(i);
        auto lower=need(e,i,Operation::SetCurrent,8000);
        e.complete(lower,{true,false,true}); // FC16 ACK, effective limit missing or too high.
        check(e.status()==Status::Frozen,"incomplete reduction freezes ordinary control immediately");
        i.sources.settings.activation=std::string(32,'c'); tick(i);
        if (outcome==0) {
            i.bus_connected=false; check(!e.step(i),"no safety write on broken bus");
            i.bus_connected=true; tick(i); check(!e.step(i),"no delayed safety write on transport recovery");
        } else {
            auto stop=need(e,i,Operation::Stop); check(stop.limit_protection && e.accepts(stop,i),"only bounded protective stop admitted");
            if (outcome==1) {
                e.manual_override(); check(!e.accepts(stop,i),"manual operator cancels protective Stop");
                e.complete(stop,{}); continue;
            }
            if (outcome>=4) {
                auto invalid=i;
                if (outcome==4) { invalid.now=stop.deadline; invalid.utc+=3; }
                else invalid.bus_connected=false;
                if (outcome==6) check(!e.step(invalid),"no dispatch across disconnected poll");
                else check(!e.accepts(stop,invalid),"expiry or disconnect refuses protective Stop");
                check(!e.accepts(stop,i),"a later good check cannot revive the refused ticket");
                e.complete(stop,{}); // refused before sending
            } else e.complete(stop,{true,outcome==2}); // ACK or unknown Stop, no resend.
            if (outcome==2) i.sample->charging.reset(); // no post-Stop false yet
        }
        tick(i); check(!e.step(i) && e.status()==Status::Frozen,"freeze persists without retries");
        i.sources.settings.activation=std::string(32,'d'); tick(i);
        check(!e.step(i) && e.status()==Status::Frozen,"new plan cannot substitute for physical recovery");
        if (outcome==2) {
            i.sample->charging=false; tick(i); check(!e.step(i),"settling protective stop cannot itself rearm");
        } else {
            e.manual_override(); i.sample->charging=false; i.activation_guard=i.sources.settings.guard=std::string(32,'2');
            tick(i); check(!e.step(i),"hand operation does not automatically restart");
        }
        i.sources.settings.activation=std::string(32,'e'); tick(i); need(e,i,Operation::Start,8000);
    }
    { Engine e; auto i=input(); activate(e,i); e.complete(need(e,i,Operation::Start,10000),{true,true});
      i.sources.house.power_w=-5760; tick(i); e.complete(need(e,i,Operation::SetCurrent,8000),{true,false});
      tick(i); check(!e.step(i) && e.status()==Status::Frozen,"missing write ACK is not an ACK with missing readback");
      i.sources.house.power_w=-6480; i.sources.settings.activation=std::string(32,'c'); tick(i);
      check(!e.step(i) && e.status()==Status::AwaitingStart,"9 A might raise the unknown result of an 8 A attempt");
      i.sources.house.power_w=0; tick(i); need(e,i,Operation::Stop); }
    { Engine e; auto i=input(); activate(e,i); e.complete(need(e,i,Operation::Start,10000),{true,true});
      i.sample->charging=true; i.sources.house.power_w=-8640; tick(i);
      e.complete(need(e,i,Operation::SetCurrent,12000),{true,false});
      i.sources.house.power_w=-7200; i.sources.settings.activation=std::string(32,'c'); tick(i);
      need(e,i,Operation::SetCurrent,10000); } // previous 10 A no longer proves the requested target
    { Engine e; auto i=input(); activate(e,i); i.sample->charging=true; i.sample->current_limit_a=16;
      e.complete(need(e,i,Operation::SetCurrent,10000),{true,false,true}); tick(i);
      auto stop=need(e,i,Operation::Stop); check(stop.limit_protection,"observed prior higher limit proves requested reduction");
      auto changed=i; changed.sources.settings.activation=std::string(32,'c');
      check(!e.accepts(stop,changed) && !e.accepts(stop,i),"intervening activation permanently cancels protective ticket"); }
}
// Every poll, including the quiet ones, must match the handwritten trace.
// No derive-from-Engine feedback: measured power changes on the next sample
// according to the fixture, independently of the action or its ACK.
void solar_day() {
    using S=Status;
    struct Period {
        int from, load_w, pv_w;
        S state;
        int due=-1, target_ma=0, measured_after_w=0;
    };
    // Three phases, max 240 V: 4320 W starts 6 A, 5040 W starts 7 A.
    // Adjust 6 s, pause 8 s, resume 10 s. A short cloud or load spike
    // must not accumulate time across a recovery or a target change.
    constexpr int h=3600;
    const Period trace[] = {
        {0,        350,     0, S::Pausing},
        {6*h,      850,   400, S::Pausing},
        {7*h,     1800,  3000, S::Pausing},
        {8*h,      680,  4999, S::Pausing},
        {9*h,      680,  5001, S::Resuming},
        {9*h+8,    680,  4999, S::Pausing},
        {9*h+12,   680,  5000, S::Resuming, 10,  6000, 4080},
        {10*h,     700,  7900, S::Adjusting},
        {10*h+4,   700,  7180, S::Adjusting, 6,  9000, 6150},
        {11*h,    3000,  7180, S::Pausing},
        {11*h+6,   700,  7180, S::Charging},
        {11*h+8,  3000,  7180, S::Pausing,   8,     0,    0},
        {11*h+90,  700,  7180, S::Resuming, 10,  9000, 6100},
        {12*h,     500, 14000, S::Adjusting, 6, 16000,10800}, // site cap
        {13*h,    3200, 11200, S::Adjusting, 6, 11000, 7540},
        {14*h,    1200,  6950, S::Adjusting},
        {14*h+4,  1200,  9200, S::Charging},
        {14*h+6,  1200,  6950, S::Adjusting, 6,  7000, 4800},
        {16*h,     600,  4921, S::Adjusting, 6,  6000, 4020},
        {17*h,     600,  4919, S::Pausing,   8,     0,    0},
        {18*h,    4200,  1800, S::Pausing},
        {21*h,     520,     0, S::Pausing}
    };
    for (bool included : {false,true}) for (int allowance : {0,720}) {
        Engine e; auto i=input(); auto &s=i.sources.settings;
        s.meter_includes_wallbox=included; i.installation_max_ma=16500;
        s.pv.max_import_w=allowance; s.pv.adjust_seconds=6;
        s.pv.pause_seconds=8; s.pv.resume_seconds=10;
        i.utc=1780869600-2; // 2026-06-08, two seconds before Vienna midnight
        arm_next_poll(e,i,2);
        int measured=0;
        const Period *p=trace;
        for (int t=0;t<24*h;t+=2) {
            if (p+1!=std::end(trace) && (p+1)->from==t) ++p;
            if (t) tick(i,2);
            s.expires=i.sample_expires=i.hardware_expires=i.sources.house.expires=i.now+5;
            i.sources.house.fetched_at=i.utc;
            i.sample->charging=measured>0; i.sample->active_power_w=measured;
            // Second household has an extra steady 720 W consumer covered
            // by the permitted import. Both must see the same EV headroom.
            i.sources.house.power_w=p->load_w+(allowance ? 720 : 0)-p->pv_w+(included ? measured : 0);
            const int elapsed=t-p->from;
            const bool due=elapsed==p->due;
            const auto state=p->due>=0 && elapsed>p->due ? (measured ? S::Charging : S::Pausing) : p->state;
            const auto a=e.step(i);
            const auto op=p->state==S::Resuming ? Operation::Start :
                          p->state==S::Adjusting ? Operation::SetCurrent : Operation::Stop;
            if (state!=e.status() || due!=a.has_value() ||
                (a && (a->operation!=op || a->target_ma!=p->target_ma || !e.accepts(*a,i)))) {
                throw std::runtime_error("solar day t="+std::to_string(t)+" included="+std::to_string(included)+
                    " allowance="+std::to_string(allowance)+" expected="+status_name(state)+
                    " actual="+status_name(e.status())+" expected mA="+std::to_string(due?p->target_ma:-1)+
                    " actual mA="+std::to_string(a?a->target_ma:-1));
            }
            if (due) { e.complete(*a,{true,true}); measured=p->measured_after_w; }
        }
    }
}

void voltage_and_import_edges() {
    struct Case {
        int phases;
        std::array<double,3> volts;
        int house_w, allowed_w, expected_ma; // -1: missing voltage evidence
    };
    const Case cases[] = {
        {1,{0,230,0},         120, 1499,    0},
        {1,{0,230,0},         120, 1500, 6000},
        {1,{0,230,0},         120, 1730, 7000},
        {2,{229,241,0},     -2891,    0,    0},
        {2,{229,241,0},     -2892,    0, 6000},
        {2,{229,241,245},   -2892,    0,    0}, // highest valid voltage, not first two
        {2,{150,300,301},   -3600,    0, 6000},
        {2,{149,300,301},   -3600,    0,   -1},
        {3,{231,232,230},   -4175,    1, 6000},
        {3,{231,232.1,230}, -4175,    1,    0},
        {3,{230,230,230},    5860,10000, 6000}
    };
    for (const auto &c:cases) for (Mode mode:{Mode::Pv,Mode::Custom}) {
        Engine e; auto i=input(); auto &s=i.sources.settings;
        s.mode=mode; s.custom.pv_enabled=true; s.phases=c.phases;
        (mode==Mode::Pv?s.pv:s.custom).max_import_w=c.allowed_w;
        i.sample->voltage_v=c.volts; i.sources.house.power_w=c.house_w;
        arm_next_poll(e,i,2);
        if (c.expected_ma>0) {
            auto a=need(e,i,Operation::Start,c.expected_ma);
            check(e.decision() && e.decision()->reason==Decision::Reason::Current,"whole-amp target reason");
            check(a.requires_house && e.accepts(a,i),"budget edge must also pass IO gate");
            ++i.sources.house.power_w;
            check(!e.accepts(a,i),"one watt short at IO gate");
        } else if (c.expected_ma<0) {
            check(!e.step(i) && e.status()==Status::SourceUnavailable && !e.decision(),"missing voltage is not a budget pause");
        } else check(!e.step(i) && e.status()==Status::Pausing && e.decision() &&
                     e.decision()->reason==Decision::Reason::Budget,"insufficient budget at whole-amp edge");
    }
}

void custom_calendar_trace() {
    // Same zero target across window end: the reason changes, not the timer.
    {
        Engine e; auto i=input(); auto &s=i.sources.settings; auto &p=s.custom;
        s.mode=Mode::Custom; p.pv_enabled=true; p.pause_seconds=4;
        p.use_schedule=true; p.weekdays={1}; p.windows={{1380,60}}; p.outside=Profile::Outside::Pause;
        i.utc=1793059197; i.sample->charging=true; i.sources.house.power_w=0;
        arm_next_poll(e,i,1);
        const double due=i.now+4;
        check(!e.step(i) && e.decision() && e.decision()->reason==Decision::Reason::Budget &&
              e.decision()->candidate_due==due,"open window with insufficient budget");
        tick(i,2);
        check(!e.step(i) && e.decision() && e.decision()->reason==Decision::Reason::Schedule &&
              e.decision()->candidate_due==due,"closed window takes precedence without restarting pause");
        tick(i,2); need(e,i,Operation::Stop);
    }
    // UTC seconds from the reference instant, not calculated with the
    // production calendar. Sunday 02:10-02:20 disappears or occurs twice.
    struct Calendar {
        int epoch, weekday;
        std::vector<Window> local;
        std::vector<std::pair<int,int>> expected;
    };
    const Calendar calendars[] = {
        {1774742400,7,{{130,140},{180,190}},{{3600,4200}}}, // Mar 29, 00 UTC; 03:00 after jump
        {1792886400,7,{{130,140}},{{600,1200},{4200,4800}}}, // Oct 25, 00 UTC
        {1793052000,1,{{1380,60}},{{0,7200}}} // Oct 26, 22 UTC; Monday into Tuesday
    };
    for (const auto &c:calendars) for (bool pv:{false,true}) {
        Engine e; auto i=input(); auto &s=i.sources.settings; auto &p=s.custom;
        s.mode=Mode::Custom; p.pv_enabled=pv; p.max_current_ma=12500;
        p.use_schedule=true; p.weekdays={c.weekday}; p.windows=c.local; p.outside=Profile::Outside::Pause;
        i.sources.house.valid=pv;
        if (!pv) { s.meter_includes_wallbox.reset(); p.max_import_w.reset(); }
        i.utc=c.epoch-4; arm_next_poll(e,i,2);
        for (int t=-2;t<=7202;t+=2) {
            if (t!=-2) tick(i,2);
            i.sources.house.fetched_at=i.utc;
            bool start=false,stop=false,running=false;
            for (auto [from,to]:c.expected) {
                start|=t==from; stop|=t==to; running|=t>from && t<=to;
            }
            i.sample->charging=running; i.sample->active_power_w=running?6500:0;
            if (start || stop) {
                auto a=need(e,i,start?Operation::Start:Operation::Stop,start?(pv?10000:12000):0);
                check(a.requires_house==(start && pv) && e.accepts(a,i),"calendar gate or PV dependency");
                e.complete(a,{true,true});
            } else check(!e.step(i) && e.status()==(running?Status::Charging:Status::Pausing) && e.decision() &&
                         e.decision()->reason==(running?Decision::Reason::Current:Decision::Reason::Schedule),
                         "unexpected action or freeze across Vienna calendar boundary");
        }
    }
}

void interrupted_delays() {
    // One invalid poll cancels accrued time. During charging it bypasses
    // the configured pause delay, including with a still pending Start.
    for (bool running:{false,true}) for (bool manual:{false,true}) {
        Engine e; auto i=input(); auto &s=i.sources.settings;
        s.pv.resume_seconds=4; s.pv.pause_seconds=30; arm_next_poll(e,i,2);
        check(!e.step(i) && e.status()==Status::Resuming,"initial resume delay");
        tick(i,2); i.sources.house.expires=i.now;
        check(!e.step(i) && e.status()==Status::SourceUnavailable,"expired house must interrupt resume");
        i.sources.house.expires=10000;
        for (int n=0;n<2;++n) {
            tick(i,2);
            check(!e.step(i) && e.status()==Status::Resuming,"no credit from before house expiry");
        }
        tick(i,2); e.complete(need(e,i,Operation::Start,10000),{true,true});
        tick(i,2); i.sample->charging=running;
        check(!e.step(i) && e.status()==(running?Status::Charging:Status::AwaitingStart),"ACK is not charging");
        tick(i,2); i.sample.reset(); i.hardware_max_ma.reset(); i.sources.house.valid=false;
        auto stop=need(e,i,Operation::Stop);
        check(e.accepts(stop,i),"lost measurements require immediate Stop without limits");
        if (manual) {
            e.manual_override();
            check(!e.accepts(stop,i),"manual takeover cancels ordinary protective Stop");
        }
        e.complete(stop,{true,true}); // even a late ACK must not reclaim manual ownership
        tick(i,2); check(!e.step(i),"no duplicate Stop during blackout");
        i.sample=input().sample; i.hardware_max_ma=32000; i.sources.house.valid=true;
        for (int n=0;n<4;++n) {
            tick(i,2);
            if (manual) check(!e.step(i) && e.status()==Status::ManualOverride,"recovery cannot undo manual priority");
            else if (n<2) check(!e.step(i) && e.status()==Status::Resuming,"recovery requires full delay");
            else if (n==2) e.complete(need(e,i,Operation::Start,10000),{true,true});
            else check(!e.step(i) && e.status()==Status::AwaitingStart,"no second recovery Start");
        }
    }
    // Same budget across a new activation must not inherit the old timer.
    for (Mode mode:{Mode::Pv,Mode::Custom}) {
        Engine e; auto i=input(); auto &s=i.sources.settings;
        s.custom.pv_enabled=true; s.pv.adjust_seconds=s.custom.adjust_seconds=4;
        arm_next_poll(e,i,2); e.complete(need(e,i,Operation::Start,10000),{true,true});
        i.sample->charging=true; i.sources.house.power_w=-5760;
        tick(i,2); check(!e.step(i) && e.status()==Status::Adjusting,"reduction delay");
        s.mode=mode; s.activation=std::string(32,'c');
        tick(i,2); check(!e.step(i) && e.status()==Status::Adjusting,"new plan starts fresh timer");
        tick(i,2); check(!e.step(i) && e.status()==Status::Adjusting,"old timer cannot trigger reduction");
        tick(i,2); need(e,i,Operation::SetCurrent,8000);
    }
}

void latched_clock_recovery() {
    for (int jump : {-60,60}) {
        Engine e; auto i=input(); activate(e,i);
        auto ticket=need(e,i,Operation::Start,10000);
        auto gate=i; gate.utc+=jump;
        check(!e.accepts(ticket,gate),"gate-only jump rejected");
        e.complete(ticket,{});
        tick(i); i.sources.settings.activation=std::string(32,'c');
        check(!e.step(i) && e.status()==Status::Frozen,"return jump after gate consumes activation");
        tick(i); check(!e.step(i),"no automatic restart after correction");
        tick(i); i.sources.settings.activation=std::string(32,'d');
        need(e,i,Operation::Start,10000);
    }
    {
        Engine e; auto i=input(); activate(e,i);
        tick(i); i.utc+=60; i.sources.clock_error=true;
        check(!e.step(i),"initial clock fault");
        tick(i); check(!e.step(i),"first stable reference while latched");
        tick(i); i.sources.settings.activation=std::string(32,'c');
        check(!e.step(i) && e.status()==Status::Frozen,"coherent clock cannot bypass explicit fault");
        tick(i); i.sources.clock_error=false;
        check(!e.step(i) && e.status()==Status::Frozen,"activation under fault remains consumed");
    }
    // HttpSource invalidates both sources on a jump. Subsequent fresh polls
    // keep the error latched until the plan supplies a different activation.
    for (int jump : {-60,60}) for (int correction : {-1,0,1}) {
        Engine e; auto i=input(); auto &s=i.sources.settings; activate(e,i);
        tick(i); i.utc+=jump; i.sources.clock_error=true;
        s.valid=i.sources.house.valid=false;
        check(!e.step(i) && e.status()==Status::Frozen,"HTTP clock fault freezes control");
        s.valid=i.sources.house.valid=true;
        for (int n=0;n<3;++n) {
            tick(i,2); i.sources.house.fetched_at=i.utc;
            check(!e.step(i) && e.status()==Status::Frozen && !e.decision(),"stable polls cannot clear HTTP latch");
        }
        tick(i,2); i.sources.clock_error=false; s.activation=std::string(32,'c');
        i.sources.house.fetched_at=i.utc;
        if (correction) {
            i.utc+=correction*jump; i.sources.house.fetched_at=i.utc;
            check(!e.step(i) && e.status()==Status::Frozen,"second jump consumes simultaneous activation");
            for (int n=0;n<3;++n) {
                tick(i,2);
                check(!e.step(i) && e.status()==Status::Frozen,"no deferred rearm after second jump");
            }
            s.activation=std::string(32,'d'); tick(i,2); i.sources.house.fetched_at=i.utc;
        }
        auto start=e.step(i);
        check(start && start->operation==Operation::Start && start->target_ma==10000 && e.accepts(*start,i),
              "first explicit activation after stable HTTP clock recovery must work");
    }
}

void clock_stop_ticket() {
    // Alternate between two individually plausible UTC offsets at successive
    // gates. An emergency Stop still uses monotonic time only.
    for (int jump : {-60,60}) {
        Engine e; auto i=input(); activate(e,i);
        e.complete(need(e,i,Operation::Start,10000),{true,true});
        tick(i); i.utc+=jump;
        const auto stop=need(e,i,Operation::Stop);
        auto gate=i; gate.utc-=jump;
        check(e.accepts(stop,gate),"emergency Stop survives UTC return");
        e.complete(stop,{true,true});
        tick(i); i.sources.settings.activation=std::string(32,'c');
        check(!e.step(i) && e.status()==Status::Frozen,"jump after protective gate consumes new choice");
        tick(i); check(!e.step(i) && e.status()==Status::Frozen,"no deferred activation");
        tick(i); i.sources.settings.activation=std::string(32,'d');
        need(e,i,Operation::Start,10000);
    }
    for (bool poll : {false,true}) for (bool jump : {false,true}) {
        Engine e; auto i=input(); activate(e,i);
        e.complete(need(e,i,Operation::Start,10000),{true,true});
        tick(i); i.sources.house.power_w=-5760;
        const auto lower=need(e,i,Operation::SetCurrent,8000);
        auto &s=i.sources.settings;
        tick(i); s.activation=std::string(32,'c'); s.mode=Mode::Manual;
        if (jump) i.utc+=60;
        if (poll) check(!e.step(i),"manual takeover at poll");
        check(!e.accepts(lower,i),"manual takeover cancels reduction at gate");
        e.complete(lower,{true,true}); // late ACK cannot restore the old Start
        tick(i); check(!e.step(i) && e.status()==Status::Frozen,"pending change stays frozen");
        tick(i); s.mode=Mode::Pv; s.activation=std::string(32,'d');
        i.sources.house.power_w=-7200;
        need(e,i,Operation::Start,10000);
    }
    for (bool during_io : {false,true}) for (int choice=0;choice<3;++choice) {
        Engine e; auto i=input(); activate(e,i);
        e.complete(need(e,i,Operation::Start,10000),{true,true});
        tick(i); i.utc+=60; i.sources.clock_error=true;
        std::optional<Action> ticket;
        if (during_io) ticket=need(e,i,Operation::Stop);
        auto &s=i.sources.settings;
        s.mode=Mode::Manual;
        s.activation=std::string(32,choice==2?'a':'c'); // 'a' was already seen at boot.
        if (choice==1) s.guard=std::string(32,'2');
        if (!during_io) ticket=e.step(i);
        if (choice==0) {
            check(during_io ? !e.accepts(*ticket,i) : !ticket, "new manual choice has priority");
        } else {
            check(ticket && ticket->clock_protection && e.accepts(*ticket,i),
                  "stale or replayed manual choice cannot withdraw protection");
        }
        if (ticket) e.complete(*ticket,{});
        check(e.status()==Status::Frozen && !e.step(i),"selection during fault cannot rearm");
        if (choice==0) {
            tick(i); i.sources.clock_error=false;
            check(!e.step(i) && e.status()==Status::Frozen,"handover cannot clear clock latch");
            tick(i); s.mode=Mode::Pv; s.activation=std::string(32,'d');
            need(e,i,Operation::Start,10000); // previous manual takeover retired the old Start
        }
    }
    for (bool poll : {false,true}) for (int fault=0;fault<5;++fault) {
        Engine e; auto i=input(); activate(e,i);
        e.complete(need(e,i,Operation::Start,10000),{true,true});
        tick(i); i.utc-=60; i.sources.clock_error=true;
        auto stop=need(e,i,Operation::Stop);
        check(stop.clock_protection && e.accepts(stop,i),"clock Stop covers outstanding Start");
        auto bad=i;
        switch (fault) {
        case 0: bad.now=stop.deadline; break;
        case 1: bad.bus_connected=false; break;
        case 2: bad.now=stop.issued_at-1; break;
        case 3: e.manual_override(); break;
        case 4: bad.sources.settings.activation=std::string(32,'c'); bad.sources.settings.mode=Mode::Manual;
                bad.sources.clock_error=false; break;
        }
        if (poll) check(!e.step(bad),"no second clock Stop during pending IO");
        else check(!e.accepts(stop,bad),"invalid or superseded clock Stop refused at gate");
        check(!e.accepts(stop,i),"restored input cannot revive refused clock Stop");
        e.complete(stop,{});
        tick(i,4); check(!e.step(i) && !e.accepts(stop,i),"no replacement clock Stop after refusal");
    }
}

void tests() {
    initialize_vienna_timezone();
    latched_clock_recovery(); clock_stop_ticket();
    solar_day(); voltage_and_import_edges(); custom_calendar_trace(); interrupted_delays();
    release_across_activations(); missing_reduction_readback();
    { Engine e; auto i=input(); i.utc+=58; i.sources.settings.mode=Mode::Custom;
      const auto epoch=static_cast<time_t>(i.utc); tm local{}; localtime_r(&epoch,&local);
      const int minute=local.tm_hour*60+local.tm_min;
      auto &p=i.sources.settings.custom; p.use_schedule=true; p.weekdays={local.tm_wday==0?7:local.tm_wday};
      p.windows={{minute,(minute+1)%1440}}; p.outside=Profile::Outside::Pause;
      activate(e,i); auto a=need(e,i,Operation::Start,32000); tick(i);
      check(!action_is_current(a,i),"time-window end cancels increase even inside its monotonic ticket"); }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      e.complete(a,{true,false});
      for(char old : {'a','b'}) { i.sources.settings.activation=std::string(32,old); tick(i);
        check(!e.step(i) && e.status()==Status::Frozen,"replayed activation cannot clear freeze"); }
      i.sources.settings.activation=std::string(32,'c'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i);
      for(int n=0;n<4096;++n) { auto id=std::to_string(n); i.sources.settings.activation=std::string(32-id.size(),'0')+id;
        tick(i); if(auto a=e.step(i)) e.complete(*a,{false,false}); }
      check(!e.step(i) && e.status()==Status::Frozen,"bounded activation history never evicts replay evidence"); }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      check(action_is_current(a,i),"valid ticket"); ++i.sources.generation; check(!action_is_current(a,i),"cancel generation");
      --i.sources.generation;
      i.sources.house.power_w=-7300; check(action_is_current(a,i),"newer sufficient surplus is not a cancelled session");
      i.sources.house.power_w=-7100; check(!action_is_current(a,i),"latest insufficient budget prevents IO");
      i.sources.house.power_w=-7200; ++i.sources.generation;
      --i.sources.generation; i.sources.house.expires=i.now; check(!action_is_current(a,i),"cancel house expiry");
      i.sources.house.expires=10000; e.complete(a,{true,true}); tick(i); check(!e.step(i),"no duplicate start");
      i.sample->charging=true; tick(i); check(!e.step(i),"ACK desired target, ignore effective limit");
      i.sample->charging=false; tick(i); check(!e.step(i) && e.status()==Status::VehicleFinished,"vehicle finished");
      i.sample->plugged_in=false; tick(i); check(!e.step(i),"unplug");
      i.sample->plugged_in=true; tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      e.complete(a,{true,false}); tick(i); check(!e.step(i) && e.status()==Status::Frozen,"unknown freezes");
      e.complete(a,{true,true}); tick(i); check(!e.step(i),"late ACK cannot unfreeze");
      i.sources.settings.activation=std::string(32,'c'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); e.manual_override(); tick(i);
      check(!e.step(i) && e.status()==Status::ManualOverride,"manual stop latch");
      i.sources.settings.revision=std::string(64,'c'); tick(i); check(!e.step(i),"save cannot activate");
      i.sources.settings.activation=std::string(32,'c'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      check(e.accepts(a,i),"owner gate before IO"); e.manual_override();
      check(!e.accepts(a,i),"manual override cancels outstanding ticket"); }
    for (bool change_mode : {false,true}) {
      Engine e; auto i=input(); activate(e,i); i.sample->charging=true; i.sources.house.power_w=1;
      auto stop=need(e,i,Operation::Stop); check(e.accepts(stop,i),"ordinary Stop initially current");
      auto changed=i;
      if (change_mode) changed.sources.settings.mode=Mode::Manual;
      else changed.sources.settings.revision=std::string(64,'c');
      check(!e.accepts(stop,changed),"plan change cancels pending Stop at IO gate");
      check(!e.accepts(stop,i),"restoring old plan cannot revive Stop");
      e.complete(stop,{}); tick(i);
      check(!e.step(i) && e.status()==Status::Frozen,"plan change during IO freezes engine");
    }
    { Engine e; auto i=input(); activate(e,i); i.sample->charging=true;
      i.sources.house.power_w=1; auto a=need(e,i,Operation::Stop); e.complete(a,{true,true});
      i.sample->charging=false; check(!e.step(i) && e.status()==Status::AwaitingStop,"pre-command false cannot prove stop");
      tick(i); check(!e.step(i),"fresh stopped observation"); }
    { Engine e; auto i=input(); activate(e,i); i.sample->charging=true;
      auto a=need(e,i,Operation::SetCurrent,10000); e.complete(a,{true,true});
      i.sample->current_limit_a=6; tick(i); check(!e.step(i),"internal load manager not echo");
      i.sources.house.valid=false; tick(i); a=need(e,i,Operation::Stop); e.complete(a,{true,true});
      tick(i); check(!e.step(i),"stop ACK no resend while charging");
      i.sample->charging=false; tick(i); check(!e.step(i),"unavailable stopped");
      i.sources.house.valid=true; i.sources.settings.pv.resume_seconds=2; tick(i); check(!e.step(i),"resume delay");
      tick(i,2); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); i.sources.settings.pv.pause_seconds=2; i.sources.house.power_w=1; i.sample->charging=true;
      check(!e.step(i),"pause delay"); tick(i); check(!e.step(i),"pause delay second"); tick(i); auto a=need(e,i,Operation::Stop);
      e.complete(a,{true,true}); tick(i); check(!e.step(i),"hold stop"); }
    { Engine e; auto i=input(); activate(e,i); i.sources.settings.pv.adjust_seconds=2; i.sample->charging=true;
      check(!e.step(i),"adjust delay"); tick(i,2); need(e,i,Operation::SetCurrent,10000); }
    for(int missing=0;missing<13;++missing) {
      Engine e; auto i=input(); activate(e,i);
      switch(missing) {
      case 0:i.sources.settings.phases.reset();break; case 1:i.sources.settings.meter_includes_wallbox.reset();break;
      case 2:i.installation_max_ma.reset();break;case 3:i.hardware_max_ma.reset();break;
      case 4:i.sources.settings.pv.max_import_w.reset();break;case 5:i.sources.settings.pv.max_current_ma.reset();break;
      case 6:i.sources.settings.pv.adjust_seconds.reset();break;case 7:i.sources.settings.pv.pause_seconds.reset();break;
      case 8:i.sources.settings.pv.resume_seconds.reset();break;case 9:i.sample->plugged_in.reset();break;
      case 10:i.sample->charging.reset();break;case 11:i.sample->voltage_v={0,0,230};break;
      case 12:i.hardware_expires=i.now;break;
      } check(!e.step(i),"missing required evidence must not start");
    }
    { Engine e; auto i=input(); activate(e,i); i.sources.settings.phases=1; i.sources.house.power_w=-1000000;
      i.hardware_max_ma=32000; i.installation_max_ma=16000; need(e,i,Operation::Start,16000); }
    { Engine e; auto i=input(); activate(e,i); i.sources.settings.phases=1;
      i.sources.settings.meter_includes_wallbox=true; i.sources.house.power_w=0; i.sample->active_power_w=1440;
      need(e,i,Operation::Start,6000); }
    { Engine e; auto i=input(); activate(e,i); i.sources.house.power_w=-4319;
      check(!e.step(i),"below six whole amps must pause"); }
    { Engine e; auto i=input(); activate(e,i); i.sources.house.power_w=-7199;
      need(e,i,Operation::Start,9000); }
    { Engine e; auto i=input(); check(!e.step(i),"restart persisted activation baseline");
      tick(i); check(!e.step(i),"persisted activation cannot resume"); }
    { Engine e; auto i=input(); activate(e,i); tick(i); i.utc+=10; check(!e.step(i) && e.status()==Status::Frozen,"clock jump"); }
    { Engine e; auto i=input(); activate(e,i); i.sample->charging=true;
      auto adjust=need(e,i,Operation::SetCurrent,10000); e.complete(adjust,{true,true});
      tick(i); i.utc+=10;
      auto stop=need(e,i,Operation::Stop);
      check(stop.clock_protection && e.accepts(stop,i),"clock fault permits only one bounded protective Stop");
      auto invalid=i; invalid.now=stop.deadline; invalid.utc+=3;
      check(!e.accepts(stop,invalid),"clock protection does not extend monotonic deadline");
      e.complete(stop,{});
      tick(i,4); check(!e.step(i),"clock fault cannot repeat Stop");
      tick(i); check(!e.step(i) && e.status()==Status::Frozen,"stable corrected clock never resumes automatically");
      // The expired Stop was never sent. A first observation of vehicle
      // finish on reactivation must not be mistaken for an acknowledged Stop.
      i.sources.settings.activation=std::string(32,'c'); i.sample->charging=false; tick(i);
      check(!e.step(i) && e.status()==Status::VehicleFinished,"uncommanded finish blocks restart");
      i.sources.settings.activation=std::string(32,'d'); tick(i);
      need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); activate(e,i); i.bus_connected=false; check(!e.step(i),"disconnect");
      i.bus_connected=true; tick(i); check(!e.step(i) && e.status()==Status::Frozen,"disconnect latch"); }
    { Engine e; auto i=input(); activate(e,i); i.sources.settings.revision=std::string(64,'c');
      check(!e.step(i) && e.status()==Status::Frozen,"revision is not activation"); }
    { Engine e; auto i=input(); i.sources.settings.mode=Mode::Custom; activate(e,i);
      i.sources.house.valid=false; need(e,i,Operation::Start,32000); }
    { Engine e; auto i=input(); i.sources.settings.mode=Mode::Custom; activate(e,i);
      auto &p=i.sources.settings.custom; p.use_schedule=true; p.weekdays={1}; p.windows={{0,1}}; p.outside=Profile::Outside::Manual;
      check(!e.step(i) && e.status()==Status::ManualHandling,"outside manual leaves charge unchanged");
      p.outside=Profile::Outside::Pause; i.sample->charging=true; need(e,i,Operation::Stop); }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      e.complete(a,{true,true}); i.sources.settings.valid=false; tick(i); need(e,i,Operation::Stop); }
    { Engine e; auto i=input(); i.sources.settings.pv.adjust_seconds=1; i.sources.settings.pv.pause_seconds=2;
      activate(e,i); auto a=need(e,i,Operation::Start,10000); e.complete(a,{true,true});
      tick(i); check(!e.step(i) && e.status()==Status::AwaitingStart,"do not repeat pending Start");
      i.sources.house.power_w=-5760; tick(i); check(!e.step(i),"lower pending limit respects adjustment delay");
      tick(i); a=need(e,i,Operation::SetCurrent,8000); check(e.accepts(a,i),"allow only freshly budgeted lower pending limit");
      e.complete(a,{true,true}); i.sources.house.power_w=-7200; tick(i);
      check(!e.step(i) && e.status()==Status::AwaitingStart,"never raise or restart while feedback outstanding");
      i.sources.house.power_w=0; tick(i); check(!e.step(i) && e.status()==Status::Pausing,"pause delay begins");
      tick(i,2); a=need(e,i,Operation::Stop); e.complete(a,{true,true});
      check(!e.step(i) && e.status()==Status::AwaitingStop,"old false cannot confirm protective Stop");
      tick(i); check(!e.step(i) && e.status()==Status::Pausing,"new false settles; no double Stop"); }
    { Engine e; auto i=input(); i.sources.settings.mode=Mode::Custom;
      i.utc=1793059197; auto &p=i.sources.settings.custom; p.use_schedule=true;
      p.weekdays={1}; p.windows={{23*60,60}}; p.outside=Profile::Outside::Pause;
      activate(e,i); auto a=need(e,i,Operation::Start,32000); e.complete(a,{true,true});
      tick(i,2); check(!schedule_contains(p,i.utc),"custom window actually ended");
      a=need(e,i,Operation::Stop); check(e.accepts(a,i),"closed pause window revokes pending Start"); }
    // A new nonce must not erase a fault in the very same observation.
    for (int fault=0;fault<4;++fault) {
      Engine e; auto i=input(); activate(e,i); i.sources.settings.activation=std::string(32,'c'); auto good=i;
      if(fault==0) i.utc=std::numeric_limits<double>::quiet_NaN();
      if(fault==1) i.utc=std::numeric_limits<double>::infinity();
      if(fault==2) i.utc-=10;
      if(fault==3) i.utc+=10;
      check(!e.step(i) && e.status()==Status::Frozen,"same-step nonce cannot erase clock fault");
      i=good; check(!e.step(i) && e.status()==Status::Frozen,"good clock cannot erase freeze");
      i.sources.settings.activation=std::string(32,'d'); tick(i); need(e,i,Operation::Start,10000);
    }
    for (int fault=0;fault<4;++fault) {
      Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000); auto good=i;
      if(fault==0) i.utc=std::numeric_limits<double>::quiet_NaN();
      if(fault==1) i.utc=std::numeric_limits<double>::infinity();
      if(fault==2) i.utc-=1;
      if(fault==3) i.utc+=10;
      check(!action_is_current(a,i) && !e.accepts(a,i),"invalid clock forbids IO");
      e.complete(a,{false,false}); i=good; tick(i);
      check(!e.step(i) && e.status()==Status::Frozen,"IO clock fault is latched");
    }
    for(int expiry=0;expiry<2;++expiry) {
      Engine e; auto i=input(); activate(e,i); i.sample->charging=true;
      auto a=need(e,i,Operation::SetCurrent,10000); e.complete(a,{true,true}); tick(i);
      if(expiry) i.sample_expires=i.now; else i.sample->charging.reset();
      a=need(e,i,Operation::Stop); check(e.accepts(a,i),"safety stop needs no fresh bool/sample/cap");
      i.hardware_max_ma.reset(); i.hardware_expires=0;
      check(action_is_current(a,i),"Stop independent of hardware readback");
      e.complete(a,{true,true}); tick(i); check(!e.step(i),"unknown cannot repeat acknowledged Stop");
      i.sample_expires=10000; i.sample->charging=true; tick(i); check(!e.step(i),"new true does not repeat Stop");
      i.sample->charging=false; tick(i); check(!e.step(i),"new false settles Stop");
    }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      e.complete(a,{true,true}); tick(i); i.sample.reset();
      a=need(e,i,Operation::Stop); check(e.accepts(a,i),"started authorization survives sample loss");
      e.complete(a,{true,false}); tick(i); check(!e.step(i) && e.status()==Status::Frozen,"failed safety Stop freezes"); }
    for(int manual=0;manual<2;++manual) {
      Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      if(manual) { e.manual_override(); i.activation_guard=std::string(32,'2'); }
      i.sources.settings.guard=i.activation_guard; i.sources.settings.activation=std::string(32,'c'); tick(i);
      check(!e.step(i),"pending action retained across activation/manual change");
      e.complete(a,{true,false}); tick(i);
      check(!e.step(i) && e.status()==Status::Frozen,"pre-outcome nonce cannot erase late unknown freeze");
      i.sources.settings.activation=std::string(32,'d'); tick(i); need(e,i,Operation::Start,10000);
    }
    { Engine e; auto i=input(); activate(e,i); auto a=need(e,i,Operation::Start,10000);
      i.sources.settings.activation=std::string(32,'c'); check(!e.accepts(a,i),"IO gate consumes in-flight nonce");
      i.sources.settings.activation=std::string(32,'d'); check(!e.step(i),"second in-flight nonce");
      e.complete(a,{true,false}); i.sources.settings.activation=std::string(32,'c'); tick(i);
      check(!e.step(i) && e.status()==Status::Frozen,"all observed pending nonces quarantined");
      i.sources.settings.activation=std::string(32,'e'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); i.sources.settings.guard=std::string(32,'0'); activate(e,i);
      check(!e.step(i),"boot guard mismatch cannot arm");
      i.sources.settings.guard=i.activation_guard; tick(i); check(!e.step(i),"matching guard alone is not activation");
      i.sources.settings.activation=std::string(32,'c'); tick(i); auto a=need(e,i,Operation::Start,10000);
      i.activation_guard=std::string(32,'2'); check(!e.accepts(a,i),"rotated owner guard cancels increase");
      e.complete(a,{false,false}); e.manual_override();
      i.sources.settings.activation=std::string(32,'d'); tick(i);
      check(!e.step(i) && e.status()==Status::ManualOverride,"late mode POST cannot undo manual Stop");
      i.sources.settings.guard=i.activation_guard; tick(i); check(!e.step(i),"same stale nonce stays consumed");
      i.sources.settings.activation=std::string(32,'e'); tick(i); need(e,i,Operation::Start,10000); }
    { Engine e; auto i=input(); i.sources.settings.mode=Mode::Custom;
      i.sources.settings.custom.max_import_w.reset(); i.sources.settings.meter_includes_wallbox.reset();
      i.sources.house.valid=false; activate(e,i); need(e,i,Operation::Start,32000); }
    for(int fault=0;fault<6;++fault) {
      Engine e; auto i=input(); activate(e,i);
      if(fault==0) i.sources.settings.pv.max_import_w=100001;
      if(fault==1) i.hardware_max_ma=32001;
      if(fault==2) i.hardware_max_ma=5999;
      // Wallbox power is UInt32, so NaN/Inf/negative injections there only
      // produce invalid C++ conversions, not malformed telemetry. Exercise
      // representable untrusted floating-point source values instead.
      if(fault==3) i.sources.house.power_w=std::numeric_limits<double>::quiet_NaN();
      if(fault==4) i.sources.house.power_w=std::numeric_limits<double>::infinity();
      if(fault==5) i.sample->voltage_v.fill(std::numeric_limits<double>::quiet_NaN());
      check(!e.step(i),"invalid feedback budget/cap cannot start");
    }
    { Profile p; p.weekdays={1}; p.windows={{23*60,60}};
      // Monday 2026-10-26 22:00 UTC = 23:00 local; Tuesday 00:59 local.
      check(schedule_contains(p,1793052000),"cross midnight start");
      check(schedule_contains(p,1793059140),"cross midnight previous weekday");
      check(!schedule_contains(p,1793059200),"end exclusive");
      p.weekdays={7}; p.windows={{120,180}};
      check(schedule_contains(p,1792888200),"autumn first 02:30");
      check(schedule_contains(p,1792891800),"autumn repeated 02:30");
      // Count real seconds for full Sunday via overlapping OR windows.
      p.windows={{0,1439},{1438,0}};
      int spring=0,autumn=0;
      for(int n=0;n<26*60;++n) {
          spring+=schedule_contains(p,1774738800+n*60)?1:0;
          autumn+=schedule_contains(p,1792879200+n*60)?1:0;
      }
      check(spring==23*60,"23h local spring day"); check(autumn==25*60,"25h local autumn day"); }
}
int main(int argc,char **argv) {
    try {
        if(argc==4 && (std::string(argv[1])=="--http" || std::string(argv[1])=="--http-stable")) {
            HttpSource source(argv[2]);
            const bool stable=std::string(argv[1])=="--http-stable";
            std::uint64_t initial=0;
            if(stable) { std::this_thread::sleep_for(std::chrono::milliseconds(600)); initial=source.snapshot()->sources.generation; }
            std::this_thread::sleep_for(std::chrono::milliseconds(std::stoi(argv[3])-(stable?600:0)));
            auto s=source.snapshot(); double now=std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count();
            std::cout<<http_status_name(s->plan_status)<<" "<<http_status_name(s->house_status)<<" "
                <<(s->sources.settings.valid && s->sources.settings.expires>now)<<" "
                <<(s->sources.house.valid && s->sources.house.expires>now);
            if(stable) std::cout<<" "<<(initial>0 && initial==s->sources.generation);
            std::cout<<"\n";
        } else { tests(); std::cout<<"automation checks passed\n"; }
        return EXIT_SUCCESS;
    } catch(const std::exception &e) { std::cerr<<e.what()<<"\n"; return EXIT_FAILURE; }
}
