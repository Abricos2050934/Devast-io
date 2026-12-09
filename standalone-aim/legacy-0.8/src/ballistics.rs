#[derive(Clone, Copy, Debug, Default)]
pub struct Point { pub x: f64, pub y: f64 }
impl Point {
    pub fn advance(self, velocity: Self, seconds: f64) -> Self {
        Self { x: self.x + velocity.x * seconds, y: self.y + velocity.y * seconds }
    }
    pub fn distance(self, other: Self) -> f64 { (self.x-other.x).hypot(self.y-other.y) }
}
#[derive(Clone, Copy, Debug)]
pub struct Intercept { pub launch: Point, pub impact: Point, pub seconds: f64 }

// First intersection of a straight projectile and a constant-velocity target.
// Shooter movement affects launch position during delay, not bullet velocity.
pub fn solve(shooter: Point, shooter_velocity: Point, target: Point,
             target_velocity: Point, speed: f64, range: f64, delay: f64) -> Option<Intercept> {
    if ![shooter.x,shooter.y,shooter_velocity.x,shooter_velocity.y,target.x,target.y,
         target_velocity.x,target_velocity.y,speed,range,delay].iter().all(|v| v.is_finite())
        || speed <= 0.0 || range <= 0.0 || delay < 0.0 { return None; }
    let launch = shooter.advance(shooter_velocity, delay);
    let gap = |t: f64| target.advance(target_velocity, delay+t).distance(launch)-speed*t;
    let limit = range / speed;
    if gap(0.0) < 1e-8 { return Some(Intercept {launch,impact:launch,seconds:0.0}); }
    // The distance-minus-travel function is convex; its minimum determines
    // whether an interception exists even if the target passes then escapes.
    let (mut left, mut right) = (0.0,limit);
    for _ in 0..96 {
        let a = left+(right-left)/3.0;
        let b = right-(right-left)/3.0;
        if gap(a) <= gap(b) { right=b; } else { left=a; }
    }
    let mut upper = (left+right)*0.5;
    if gap(limit) < gap(upper) { upper=limit; }
    if gap(upper) > 1e-7 { return None; }
    let mut lower = 0.0;
    for _ in 0..96 {
        let middle=(lower+upper)*0.5;
        if gap(middle) > 0.0 { lower=middle; } else { upper=middle; }
    }
    Some(Intercept {launch, impact:target.advance(target_velocity,delay+upper), seconds:upper})
}

pub fn forecast_intercept(own: crate::motion::Forecast, target: crate::motion::Forecast,
                          speed: f64, range: f64, delay: f64) -> Option<Intercept> {
    if ![speed,range,delay].iter().all(|v|v.is_finite()) || speed<=0.0 || range<=0.0 || delay<0.0 { return None; }
    let launch=own.at(delay);
    if target.turn.is_none() || target.speed()>=speed {
        return solve(launch,Point::default(),target.position,target.velocity,speed,range,delay);
    }
    // With target speed below projectile speed, distance minus travel strictly
    // decreases, including the bounded turn's tangent continuation.
    let gap=|t:f64|target.at(delay+t).distance(launch)-speed*t;
    let (mut lo,mut hi)=(0.0,range/speed);
    if gap(hi)>0.0 { return None; }
    for _ in 0..80 {
        let middle=(lo+hi)*0.5;
        if gap(middle)>0.0 {lo=middle;}else{hi=middle;}
    }
    Some(Intercept{launch,impact:target.at(delay+hi),seconds:hi})
}

#[cfg(test)]
mod tests {
    use super::*;
    fn p(x:f64,y:f64)->Point { Point{x,y} }
    #[test] fn stationary() {
        let s=solve(p(0.,0.),p(0.,0.),p(500.,0.),p(0.,0.),1000.,900.,0.08).unwrap();
        assert!((s.seconds-0.5).abs()<1e-7);
    }
    #[test] fn shooter_changes_launch() {
        let a=solve(p(0.,0.),p(200.,0.),p(500.,100.),p(0.,50.),1000.,900.,0.1).unwrap();
        assert!((a.launch.x-20.).abs()<1e-8);
        assert!((a.launch.distance(a.impact)-1000.*a.seconds).abs()<1e-6);
    }
    #[test] fn does_not_inherit_walk_speed() {
        let a=solve(p(0.,0.),p(200.,0.),p(500.,0.),p(0.,0.),1000.,900.,0.1).unwrap();
        assert!((a.seconds-0.48).abs()<1e-7);
    }
    #[test] fn receding_too_fast() { assert!(solve(p(0.,0.),p(0.,0.),p(500.,0.),p(1500.,0.),1000.,900.,0.).is_none()); }
    #[test] fn approaching_fast_uses_first_root() {
        let a=solve(p(0.,0.),p(0.,0.),p(500.,0.),p(-2000.,0.),1000.,900.,0.).unwrap();
        assert!((a.seconds-1./6.).abs()<1e-7);
    }
    #[test] fn finite_range() { assert!(solve(p(0.,0.),p(0.,0.),p(1000.,0.),p(0.,0.),1000.,900.,0.).is_none()); }
    #[test] fn invalid_input() { assert!(solve(p(0.,0.),p(0.,0.),p(f64::NAN,0.),p(0.,0.),1000.,900.,0.).is_none()); }
    #[test] fn independent_time_step_simulation() {
        let own=p(30.,80.);let ov=p(160.,-50.);let enemy=p(450.,300.);let ev=p(-80.,110.);
        let solution=solve(own,ov,enemy,ev,1400.,900.,0.08).unwrap();
        let d=p(solution.impact.x-solution.launch.x,solution.impact.y-solution.launch.y);
        let length=d.x.hypot(d.y);
        let velocity=p(d.x/length*1400.,d.y/length*1400.);
        let steps=10000;let dt=solution.seconds/steps as f64;
        let mut bullet=own.advance(ov,0.08);let mut target=enemy.advance(ev,0.08);
        for _ in 0..steps {bullet=bullet.advance(velocity,dt);target=target.advance(ev,dt);}
        assert!(bullet.distance(target)<1e-6);
    }
}
