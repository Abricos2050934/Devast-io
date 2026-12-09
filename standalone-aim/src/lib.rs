#![allow(static_mut_refs)]
mod ballistics;
use ballistics::{Point,Intercept};
const SIDE: usize=9;
const COUNT: usize=SIDE*SIDE;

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
    pixels:Vec<u8>, template:[f64;COUNT], acquired:bool,
    target:Point, confidence:f64, world:Option<[Axis;4]>,
    own_id:i32, last_at:f64, solution:Option<Intercept>,
}
impl Engine {
    const fn new()->Self {Self {pixels:Vec::new(),template:[0.;COUNT],acquired:false,target:Point{x:0.,y:0.},confidence:0.,world:None,own_id:0,last_at:0.,solution:None}}
    fn patch(&self,w:usize,x:usize,y:usize)->[f64;COUNT] {
        let mut patch=[0.;COUNT];
        for row in 0..SIDE {for col in 0..SIDE {
            let i=((y+row-4)*w+x+col-4)*4;
            patch[row*SIDE+col]=self.pixels[i] as f64*0.2126+self.pixels[i+1] as f64*0.7152+self.pixels[i+2] as f64*0.0722;
        }}patch
    }
}
static mut ENGINE:Engine=Engine::new();
fn normalized(mut patch:[f64;COUNT])->Option<[f64;COUNT]> {
    let mean=patch.iter().sum::<f64>()/COUNT as f64;
    let mut energy=0.;for x in &mut patch {*x-=mean;energy+=*x**x;}
    if energy/(COUNT as f64)<20. {return None;}
    let norm=energy.sqrt();for x in &mut patch {*x/=norm;}Some(patch)
}
#[no_mangle] pub extern "C" fn frame_buffer(length:usize)->*mut u8 {unsafe {
    if length>4*512*512 {return core::ptr::null_mut();}
    ENGINE.pixels.resize(length,0);ENGINE.pixels.as_mut_ptr()
}}
#[no_mangle] pub extern "C" fn reset(){unsafe {ENGINE=Engine::new();}}
#[no_mangle] pub extern "C" fn process_frame(width:usize,height:usize,left:f64,top:f64,_at:f64,acquire:i32,seed_x:f64,seed_y:f64)->i32 {unsafe {
    let e=&mut ENGINE;
    if width<SIDE || height<SIDE || width*height*4!=e.pixels.len() || ![left,top,seed_x,seed_y].iter().all(|v|v.is_finite()) {return 0;}
    if acquire!=0 || !e.acquired {
        let x=(seed_x-left).round() as isize;let y=(seed_y-top).round() as isize;
        if x<4 || y<4 || x+4>=width as isize || y+4>=height as isize{return 0;}
        if let Some(patch)=normalized(e.patch(width,x as usize,y as usize)) {e.template=patch;e.acquired=true;e.target=Point{x:left+x as f64,y:top+y as f64};e.confidence=1.;return 1;}return 0;
    }
    let mut best=-1.;let mut location=None;
    for y in 4..height-4 {for x in 4..width-4 {
        if let Some(patch)=normalized(e.patch(width,x,y)) {
            let score=patch.iter().zip(e.template).map(|(a,b)|a*b).sum::<f64>();
            let distance=(left+x as f64-e.target.x).hypot(top+y as f64-e.target.y);
            let objective=score-distance*0.0001;
            if objective>best {best=objective;location=Some((x,y,score));}
        }
    }}
    if let Some((x,y,score))=location {e.confidence=score;if score>=0.72 {e.target=Point{x:left+x as f64,y:top+y as f64};return 1;}}
    e.acquired=false;0
}}
#[no_mangle] pub extern "C" fn target_x()->f64 {unsafe {ENGINE.target.x}}
#[no_mangle] pub extern "C" fn target_y()->f64 {unsafe {ENGINE.target.y}}
#[no_mangle] pub extern "C" fn confidence()->f64 {unsafe {ENGINE.confidence}}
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
    #[test] fn template_rejects_flat_patch(){assert!(normalized([50.;COUNT]).is_none());}
    #[test] fn template_normalizes_brightness(){let mut a=[0.;COUNT];for(i,x)in a.iter_mut().enumerate(){*x=i as f64*3.;}let b=a.map(|x|x*0.7+20.);let na=normalized(a).unwrap();let nb=normalized(b).unwrap();assert!(na.iter().zip(nb).map(|(x,y)|x*y).sum::<f64>()>0.999999);}
}
