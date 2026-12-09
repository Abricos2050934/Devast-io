#![allow(static_mut_refs)]
mod ballistics;
mod motion;
use ballistics::{Point, Intercept};
use motion::{Forecast, Track};

struct Engine { own:Track, target:Track, own_id:i32, last_at:f64, model:Option<Forecast>, solution:Option<Intercept> }
impl Engine {
    const fn new()->Self {Self{own:Track::new(),target:Track::new(),own_id:0,last_at:0.0,model:None,solution:None}}
    fn process(&mut self,at:f64,own_id:i32,own:Point,target:Point,speed:f64,range:f64,delay:f64)->bool {
        self.solution=None;
        if ![at,own.x,own.y,target.x,target.y,speed,range,delay].iter().all(|v|v.is_finite())||own_id<=0 {return false;}
        if own_id!=self.own_id || at<self.last_at { *self=Self::new(); }
        self.own.observe(at*0.001,own);self.target.observe(at*0.001,target);
        self.own_id=own_id;self.last_at=at;
        let target=self.target.forecast();self.model=Some(target);
        self.solution=ballistics::forecast_intercept(self.own.forecast(),target,speed,range,delay);
        self.solution.is_some()
    }
}
static mut ENGINE:Engine=Engine::new();
#[no_mangle] pub extern "C" fn reset(){unsafe {ENGINE=Engine::new();}}
#[no_mangle] pub extern "C" fn process_world(at:f64,own_id:i32,own_x:f64,own_y:f64,target_x:f64,target_y:f64,speed:f64,range:f64,delay:f64)->i32 {unsafe {
    ENGINE.process(at,own_id,Point{x:own_x,y:own_y},Point{x:target_x,y:target_y},speed,range,delay) as i32
}}
#[no_mangle] pub extern "C" fn aim_x()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.impact.x)}}
#[no_mangle] pub extern "C" fn aim_y()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.impact.y)}}
#[no_mangle] pub extern "C" fn launch_x()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.launch.x)}}
#[no_mangle] pub extern "C" fn launch_y()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.launch.y)}}
#[no_mangle] pub extern "C" fn flight_seconds()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.seconds)}}
#[no_mangle] pub extern "C" fn motion_kind()->i32 {unsafe {ENGINE.model.is_some_and(|m|m.turn.is_some()) as i32}}
#[no_mangle] pub extern "C" fn target_vx()->f64 {unsafe {ENGINE.model.map_or(0.0,|m|m.velocity.x)}}
#[no_mangle] pub extern "C" fn target_vy()->f64 {unsafe {ENGINE.model.map_or(0.0,|m|m.velocity.y)}}

#[cfg(test)] mod tests {
    use super::*;
    #[test] fn curved_intercept_matches_independent_motion() {
        let mut engine=Engine::new();let rate=1.5f64;
        for i in 0..=30 {let t=i as f64*0.02;assert!(engine.process(t*1000.0,7,Point{x:100.0*t,y:0.0},Point{x:400.0+120.0*(rate*t).cos(),y:120.0*(rate*t).sin()},1400.0,900.0,0.08));}
        assert!(engine.model.unwrap().turn.is_some());
        let shot=engine.solution.unwrap();let impact_time=0.6+0.08+shot.seconds;
        let expected=Point{x:400.0+120.0*(rate*impact_time).cos(),y:120.0*(rate*impact_time).sin()};
        assert!(shot.impact.distance(expected)<0.01);
        assert!((shot.impact.distance(shot.launch)-1400.0*shot.seconds).abs()<1e-6);
        assert!((shot.launch.x-68.0).abs()<1e-6);
    }
    #[test] fn session_and_clock_reset_history() {
        let mut engine=Engine::new();
        for i in 0..10 {engine.process(i as f64*20.0,7,Point::default(),Point{x:400.0,y:i as f64*4.0},1400.0,900.0,0.08);}
        engine.process(220.0,8,Point::default(),Point{x:400.0,y:0.0},1400.0,900.0,0.08);
        assert!(engine.model.unwrap().velocity.y.abs()<1e-8);
        engine.process(10.0,8,Point::default(),Point{x:400.0,y:0.0},1400.0,900.0,0.08);
        assert!(engine.model.unwrap().velocity.y.abs()<1e-8);
    }
}
