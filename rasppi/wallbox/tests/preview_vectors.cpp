// Differential test only. Links Engine, not the serial or control transports.
// A synthetic ready vehicle adopts each requested change before the next sample.
#include "automation.hpp"
#include <iostream>
#include <stdexcept>
using namespace wallbox::automation;

struct Scenario {
    const char *name;
    int epoch, weekday;
    Window window;
    Profile::Outside outside;
};

int main() {
    initialize_vienna_timezone();
    const Scenario scenarios[]={
        {"load",1793383200,0,{},Profile::Outside::Unset},
        // Monday 23:58:56 Vienna. End on Tuesday, which is not selected.
        {"night",1767653936,1,{1439,1},Profile::Outside::Pause},
        {"manual",1767653936,1,{1439,1},Profile::Outside::Manual},
        // 01:59 jumps to 03:00; 02:10 occurs twice in October.
        {"spring",1774745936,7,{119,121},Profile::Outside::Pause},
        {"summer-fold",1792886996,7,{130,131},Profile::Outside::Pause},
        {"winter-fold",1792890596,7,{130,131},Profile::Outside::Pause}
    };
    for (const auto &test:scenarios)
    for (int type : {0,1,2}) for (int phases : {1,2,3})
    for (int included : {0,1}) for (int allowance : {0,500}) {
        if(test.weekday && !type) continue;
        Engine e;
        Input i;
        i.now=100; i.utc=test.epoch; i.bus_connected=true;
        i.installation_max_ma=16500; i.hardware_max_ma=22000;
        i.sample.emplace(); i.sample->plugged_in=true; i.sample->charging=false;
        i.sample->voltage_v={230,235,240};
        auto &s=i.sources.settings;
        s.mode=type ? Mode::Custom : Mode::Pv;
        s.valid=true; s.guard=i.activation_guard=std::string(32,'a');
        s.activation=std::string(32,'b'); s.revision=std::string(64,'c');
        s.phases=phases; s.meter_includes_wallbox=included!=0;
        auto &p=type ? s.custom : s.pv;
        p.adjust_seconds=4; p.resume_seconds=6; p.pause_seconds=8;
        p.max_current_ma=20500; p.max_import_w=allowance;
        p.pv_enabled=type!=2; p.use_schedule=false;
        if(test.weekday) {
            p.use_schedule=true; p.weekdays={test.weekday}; p.windows={test.window}; p.outside=test.outside;
        }
        i.sample_at=i.now; i.sample_expires=s.expires=i.now+6;
        if(e.step(i)) throw std::runtime_error("boot action");
        s.activation=std::string(32,'d');
        int current=0;
        for(int tick=0; tick<96; ++tick) {
            // Alternating clouds, near-6A and clipped peaks. The house
            // meter includes only the previous measured draw, never the target.
            const int per=phases*240;
            const int net[]={800,-6*per+1,-6*per,-9*per,-7*per,-20000,-per,0};
            int actual=per*(current/1000);
            int grid=(test.weekday ? -9*per : net[tick/12])+(included?actual:0);
            i.now+=2; i.utc+=2; i.sample_at=i.now;
            i.sample->charging=current>0; i.sample->current_limit_a=current/1000.;
            i.sample->active_power_w=actual;
            i.hardware_expires=i.sample_expires=s.expires=i.now+6;
            i.sources.house={true,i.now+6,i.utc,static_cast<double>(grid)};
            // Expire exactly at evaluation, during resume and after release.
            const bool house_gap=test.weekday==1 && (tick==3 || tick==12);
            const bool box_gap=test.weekday==1 && tick==21;
            if(house_gap) i.sources.house.expires=i.now;
            if(box_gap) i.sample_expires=i.now;
            auto a=e.step(i);
            auto d=e.decision();
            const auto status=e.status();
            if(!d && status!=Status::SourceUnavailable && status!=Status::ManualHandling)
                throw std::runtime_error("unexpected missing target");
            const char *op="-";
            if(a) {
                if(!e.accepts(*a,i)) throw std::runtime_error("authorization");
                op=a->operation==Operation::Stop?"stop":a->operation==Operation::Start?"start":"set_current";
                current=a->target_ma;
                e.complete(*a,{true,true});
            }
            std::cout<<test.name<<' '<<type<<' '<<phases<<' '<<included<<' '<<allowance<<' '<<tick<<' '<<grid<<' '<<actual
                <<' '<<house_gap<<' '<<box_gap<<' '<<(d?d->target_ma:-1)<<' '<<current<<' '<<op<<' '
                <<(d && d->candidate_due?*d->candidate_due-i.now:0)<<' '<<status_name(status)<<' '
                <<(!d?"-":d->reason==Decision::Reason::Schedule?"schedule":
                    d->reason==Decision::Reason::Budget?"budget":"current")<<'\n';
        }
    }
}
