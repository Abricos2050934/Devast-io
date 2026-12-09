#![allow(static_mut_refs)]
mod ballistics;
use ballistics::{Point,Intercept};
#[derive(Clone,Copy)]
struct Axis { position:f64, velocity:f64, covariance:[f64;4] }
impl Axis {
    fn new(position:f64)->Self {Self {position,velocity:0.0,covariance:[25.,0.,0.,2500.]}}
    fn observe(&mut self, measured:f64, dt:f64, noise:f64) {
        let [a,b,c,d]=self.covariance;
        let q=1800.;let dt2=dt*dt;
        let aa=a+dt*(b+c)+dt2*d+q*dt2*dt2/4.;
        let bb=b+dt*d+q*dt2*dt/2.;let cc=c+dt*d+q*dt2*dt/2.;let dd=d+q*dt2;
        let k0=aa/(aa+noise);let k1=cc/(aa+noise);
        self.position+=self.velocity*dt;
        let residual=measured-self.position;
        self.position+=k0*residual;self.velocity+=k1*residual;
        self.covariance=[(1.-k0)*aa,(1.-k0)*bb,cc-k1*aa,dd-k1*bb];
    }
}
struct Engine {
    world:Option<[Axis;4]>, own_id:i32, last_at:f64, solution:Option<Intercept>,
}
impl Engine {
    const fn new()->Self {Self {world:None,own_id:0,last_at:0.,solution:None}}
}
static mut ENGINE:Engine=Engine::new();
#[no_mangle] pub extern "C" fn reset(){unsafe {ENGINE=Engine::new();}}
#[no_mangle] pub extern "C" fn process_world(at:f64,own_id:i32,own_x:f64,own_y:f64,target_x:f64,target_y:f64,speed:f64,range:f64,delay:f64)->i32 {unsafe {
    let e=&mut ENGINE;e.solution=None;
    if ![at,own_x,own_y,target_x,target_y,speed,range,delay].iter().all(|v|v.is_finite()) || own_id<=0 {return 0;}
    let dt=(at-e.last_at)*0.001;
    let values=[own_x,own_y,target_x,target_y];
    if e.world.is_none() || e.own_id!=own_id || dt<=0. || dt>0.5 {
        e.world=Some(values.map(Axis::new));
    }else if let Some(ref mut axes)=e.world {
        for (i,(axis,value)) in axes.iter_mut().zip(values).enumerate() {axis.observe(value,dt,if i<2 {0.25}else{2.});}
    }
    e.last_at=at;e.own_id=own_id;
    let a=e.world.unwrap();
    e.solution=ballistics::solve(Point{x:a[0].position,y:a[1].position},Point{x:a[0].velocity,y:a[1].velocity},Point{x:a[2].position,y:a[3].position},Point{x:a[2].velocity,y:a[3].velocity},speed,range,delay);
    if e.solution.is_some(){1}else{0}
}}
#[no_mangle] pub extern "C" fn aim_x()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.impact.x)}}
#[no_mangle] pub extern "C" fn aim_y()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.impact.y)}}
#[no_mangle] pub extern "C" fn launch_x()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.launch.x)}}
#[no_mangle] pub extern "C" fn launch_y()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.launch.y)}}
#[no_mangle] pub extern "C" fn flight_seconds()->f64 {unsafe {ENGINE.solution.map_or(f64::NAN,|s|s.seconds)}}

#[cfg(test)] mod tests {
    use super::*;
    #[test] fn motion_filter_tracks_constant_velocity(){
        let mut a=Axis::new(0.);for k in 1..100 {a.observe(k as f64*4.,0.04,0.25);}
        assert!((a.velocity-100.).abs()<0.1);
    }
}
