use crate::ballistics::Point;
use std::collections::VecDeque;

#[derive(Clone, Copy, Debug)]
struct Sample { at: f64, point: Point }

#[derive(Clone, Copy, Debug)]
pub struct Turn { center: Point, rate: f64, horizon: f64 }

#[derive(Clone, Copy, Debug)]
pub struct Forecast { pub position: Point, pub velocity: Point, pub turn: Option<Turn> }
impl Forecast {
    pub fn speed(self) -> f64 {
        self.turn.map_or(self.velocity.x.hypot(self.velocity.y), |t| self.position.distance(t.center)*t.rate.abs())
    }
    pub fn at(self, seconds: f64) -> Point {
        if let Some(turn) = self.turn {
            let t = seconds.min(turn.horizon);
            let (sin, cos) = (turn.rate * t).sin_cos();
            let x = self.position.x - turn.center.x;
            let y = self.position.y - turn.center.y;
            let dx = x * cos - y * sin;
            let dy = x * sin + y * cos;
            return Point { x: turn.center.x + dx - dy * turn.rate * (seconds - t),
                           y: turn.center.y + dy + dx * turn.rate * (seconds - t) };
        }
        self.position.advance(self.velocity, seconds)
    }
}

pub struct Track { samples: VecDeque<Sample>, cadence: f64, changed_at: f64 }
impl Track {
    pub const fn new() -> Self { Self { samples: VecDeque::new(), cadence: 0.02, changed_at: 0.0 } }
    pub fn observe(&mut self, at: f64, point: Point) {
        if let Some(last) = self.samples.back() {
            // Re-reading one renderer frame must not reset the velocity.
            if at <= last.at { return; }
            let dt = at - last.at;
            if dt > 0.5 || point.distance(last.point) > 80.0 + 1200.0 * dt {
                self.samples.clear(); self.cadence = 0.02;
            } else if point.distance(last.point) > 0.05 {
                let gap = at - self.changed_at;
                if gap < 0.3 { self.cadence += 0.3 * (gap - self.cadence); }
                self.changed_at = at;
            }
        }
        if self.samples.is_empty() { self.changed_at = at; }
        self.samples.push_back(Sample { at, point });
        while self.samples.len() > 32 || self.samples.front().is_some_and(|s| at - s.at > 0.42) {
            self.samples.pop_front();
        }
    }
    pub fn forecast(&self) -> Forecast {
        let last = *self.samples.back().expect("observed track");
        let window = (self.cadence * 2.2).clamp(0.08, 0.24);
        let recent: Vec<_> = self.samples.iter().copied().filter(|s| last.at - s.at <= window + 1e-8).collect();
        let velocity = if last.at - self.changed_at > (self.cadence * 1.5).max(0.06) {
            Point::default()
        } else { slope(&recent) };
        let turn = self.turn(velocity);
        Forecast { position: last.point, velocity, turn }
    }
    fn turn(&self, velocity: Point) -> Option<Turn> {
        let points: Vec<_> = self.samples.iter().copied().collect();
        let last = *points.last()?;
        let span = last.at - points.first()?.at;
        if points.len() < 7 || span < 0.18 || velocity.x.hypot(velocity.y) < 30.0 { return None; }
        let count = points.len() as f64;
        // Fit the center in coordinates relative to the newest observation.
        // This avoids cancellation when world coordinates are large.
        let mut sums = [0.0; 8];
        for sample in &points {
            let x = sample.point.x - last.point.x;
            let y = sample.point.y - last.point.y;
            let q = x*x + y*y;
            for (sum, value) in sums.iter_mut().zip([x,y,q,x*x,x*y,y*y,x*q,y*q]) { *sum += value / count; }
        }
        let [x,y,q,xx,xy,yy,xq,yq] = sums;
        let a = xx-x*x; let b = xy-x*y; let c = yy-y*y;
        let determinant = a*c-b*b;
        if determinant <= (a+c).powi(2)*1e-6 { return None; }
        let d = (xq-x*q)*0.5; let e = (yq-y*q)*0.5;
        let cx = (d*c-e*b)/determinant; let cy = (e*a-d*b)/determinant;
        let center = Point { x: last.point.x+cx, y: last.point.y+cy };
        let radius = cx.hypot(cy);
        if !(10.0..=5000.0).contains(&radius) { return None; }
        let line = slope(&points);
        let mut radial_error = 0.0; let mut linear_error = 0.0;
        let mut angles = Vec::with_capacity(points.len());
        let mut previous = 0.0;
        for (index, sample) in points.iter().enumerate() {
            radial_error += (sample.point.distance(center)-radius).powi(2);
            linear_error += sample.point.distance(last.point.advance(line, sample.at-last.at)).powi(2);
            let mut angle = (sample.point.y-center.y).atan2(sample.point.x-center.x);
            if index > 0 {
                while angle-previous > std::f64::consts::PI { angle -= std::f64::consts::TAU; }
                while angle-previous < -std::f64::consts::PI { angle += std::f64::consts::TAU; }
            }
            angles.push((sample.at-last.at,angle)); previous = angle;
        }
        let radial_rms = (radial_error/count).sqrt();
        if radial_rms > (velocity.x.hypot(velocity.y)*span*0.012).max(0.55)
            || radial_error > linear_error*0.36 || linear_error/count < 0.25 { return None; }
        let mean_t = angles.iter().map(|p|p.0).sum::<f64>()/count;
        let mean_a = angles.iter().map(|p|p.1).sum::<f64>()/count;
        let rate = angles.iter().map(|p|(p.0-mean_t)*(p.1-mean_a)).sum::<f64>()
            / angles.iter().map(|p|(p.0-mean_t).powi(2)).sum::<f64>();
        if !rate.is_finite() || !(0.12..=8.0).contains(&rate.abs()) || rate.abs()*span < 0.12 { return None; }
        // Reject alternating strafe, a corner or a recent change in turn rate.
        if angles.windows(2).any(|p|(p[1].1-p[0].1)*rate < -0.003) { return None; }
        if angles.iter().any(|(t,a)|(a-mean_a-rate*(t-mean_t)).abs()>0.035) { return None; }
        let tangent = Point { x: cy*rate, y: -cx*rate };
        let v = velocity.x.hypot(velocity.y); let speed = tangent.x.hypot(tangent.y);
        let agreement = (tangent.x*velocity.x+tangent.y*velocity.y)/(speed*v);
        if !(0.65..=1.45).contains(&(speed/v)) || agreement < 0.9 { return None; }
        Some(Turn { center, rate, horizon: (span*2.0).min(0.8) })
    }
}

fn slope(samples: &[Sample]) -> Point {
    if samples.len() < 2 { return Point::default(); }
    let last = samples.last().unwrap();
    let count = samples.len() as f64;
    let t = samples.iter().map(|s|s.at-last.at).sum::<f64>()/count;
    let x = samples.iter().map(|s|s.point.x-last.point.x).sum::<f64>()/count;
    let y = samples.iter().map(|s|s.point.y-last.point.y).sum::<f64>()/count;
    let denominator = samples.iter().map(|s|(s.at-last.at-t).powi(2)).sum::<f64>();
    if denominator < 1e-10 { return Point::default(); }
    Point { x: samples.iter().map(|s|(s.at-last.at-t)*(s.point.x-last.point.x-x)).sum::<f64>()/denominator,
            y: samples.iter().map(|s|(s.at-last.at-t)*(s.point.y-last.point.y-y)).sum::<f64>()/denominator }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn p(x:f64,y:f64)->Point { Point{x,y} }
    #[test] fn learns_speed_without_position_lag() {
        let mut track=Track::new();for i in 0..=5 { track.observe(i as f64*0.02,p(i as f64*4.0,0.0)); }
        let m=track.forecast();assert!((m.velocity.x-200.0).abs()<1e-6);assert_eq!(m.position.x,20.0);
    }
    #[test] fn responds_to_reversal_within_eighty_ms() {
        let mut track=Track::new();for i in 0..=25 {track.observe(i as f64*0.02,p(i as f64*4.0,0.0));}
        for i in 1..=4 {track.observe(0.5+i as f64*0.02,p(100.0-i as f64*4.0,0.0));}
        let m=track.forecast();assert!(m.velocity.x< -190.0);assert!(m.turn.is_none());
    }
    #[test] fn stops_and_keeps_repeated_frame_velocity() {
        let mut track=Track::new();for i in 0..=25 {track.observe(i as f64*0.02,p(i as f64*4.0,0.0));}
        track.observe(0.5,p(100.0,0.0));assert!((track.forecast().velocity.x-200.0).abs()<1e-6);
        for i in 1..=5 {track.observe(0.5+i as f64*0.02,p(100.0,0.0));}
        assert!(track.forecast().velocity.x.abs()<1e-6);assert!(track.forecast().turn.is_none());
    }
    #[test] fn rejects_teleport_history() {
        let mut track=Track::new();track.observe(0.0,p(0.0,0.0));track.observe(0.02,p(2000.0,0.0));
        assert_eq!(track.forecast().velocity.x,0.0);
    }
    #[test] fn stable_turn_predicts_arc() {
        let mut track=Track::new();for i in 0..=25 {let t=i as f64*0.02;track.observe(t,p(150.0*(t*2.0).cos(),150.0*(t*2.0).sin()));}
        let m=track.forecast();assert!(m.turn.is_some());let next=m.at(0.3);
        assert!(next.distance(p(150.0*1.6f64.cos(),150.0*1.6f64.sin()))<0.01);
    }
    #[test] fn corner_and_noise_do_not_invent_an_orbit() {
        let mut track=Track::new();for i in 0..=25 {let t=i as f64*0.02;track.observe(t,p(200.0*t,if i%2==0{0.25}else{-0.25}));}
        assert!(track.forecast().turn.is_none());
        for i in 1..=4 {track.observe(0.5+i as f64*0.02,p(100.0,i as f64*4.0));}
        let m=track.forecast();assert!(m.turn.is_none());assert!(m.velocity.x.abs()<1.0&&m.velocity.y>190.0);
    }
}
