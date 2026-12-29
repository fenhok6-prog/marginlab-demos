'use strict';
// Arc lab. Distances in metres, time in seconds, x rightwards, y upwards.
const Flight = (() => {
  const g = 9.81, rim = 3.05, radius = 0.225, ball = 0.12;
  const defaults = Object.freeze({speed:7.8, angle:51, wind:0, k:0.018, h:2.05, distance:4.60, dt:1/240});
  const inside = offset => Math.abs(offset) <= radius-ball+1e-12;

  // Parametric cubic Hermite curve. Derivatives at both ends match RK4 velocities.
  function between(a, b, u) {
    const d = b.t-a.t;
    function component(key, v) {
      const delta = b[key]-a[key], start = d*a[v], end = d*b[v];
      const c = 3*delta-2*start-end, e = start+end-2*delta;
      return [a[key]+u*(start+u*(c+u*e)), (start+u*(2*c+u*3*e))/d];
    }
    const [x,vx] = component('x','vx'), [y,vy] = component('y','vy');
    return {x,y,vx,vy,t:a.t+u*d};
  }

  function shoot(options={}) {
    const {speed,angle,wind,k,h,distance,dt} = {...defaults,...options};
    if (![speed,angle,wind,k,h,distance,dt].every(Number.isFinite) ||
        speed<0 || angle<0 || angle>90 || k<0 || h<0 || dt<1e-5 || dt>0.05)
      throw new RangeError('Parameters outside the integration domain');
    function derivative([x,y,vx,vy]) {
      const relative = vx-wind, factor = -k*Math.hypot(relative,vy);
      return [vx,vy,factor*relative,-g+factor*vy];
    }
    const advance = (p,q,f) => p.map((v,j)=>v+q[j]*dt*f);
    function step(a, index) {
      const p = [a.x,a.y,a.vx,a.vy];
      const A = derivative(p), B = derivative(advance(p,A,0.5));
      const C = derivative(advance(p,B,0.5)), D = derivative(advance(p,C,1));
      const [x,y,vx,vy] = p.map((z,i)=>z+dt*(A[i]+2*B[i]+2*C[i]+D[i])/6);
      return {x,y,vx,vy,t:index*dt};
    }
    const rad = angle*Math.PI/180;
    const points = [{x:0,y:h,vx:speed*Math.cos(rad),vy:speed*Math.sin(rad),t:0}];
    let top = points[0], crossing = null, ground = null;
    for (let index=1; index<=Math.ceil(12/dt); index++) {
      const a=points.at(-1), b=step(a,index);
      const at=u=>between(a,b,u);
      // Locate a decreasing event only. Split a step containing the apex first.
      function bisect(field, level, lo=0) {
        let hi=1;
        for (let i=0;i<48;i++) {
          const mid=(lo+hi)/2;
          if (at(mid)[field]>level) lo=mid; else hi=mid;
        }
        return (lo+hi)/2;
      }
      let from=0;
      if (a.vy>0 && b.vy<=0) {
        from=bisect('vy',0);
        top=at(from);
      }
      if (!crossing && b.vy<0 && top.y>rim+1e-12 && at(from).y>=rim && b.y<=rim) {
        const p=at(bisect('y',rim,from));
        if (p.vy < -1e-8) {
          const offset=p.x-distance;
          crossing={...p,offset,clear:inside(offset)};
        }
      }
      if (b.y<=0 && b.vy<0) {
        ground=at(bisect('y',0,from));
        ground.y=0;
        points.push(ground);
        break;
      }
      points.push(b);
    }
    if (!ground) throw new RangeError('No ground contact within 12 s');
    function sample(t) {
      if (t<=0) return points[0];
      if (t>=ground.t) return ground;
      const i=Math.min(Math.floor(t/dt),points.length-2);
      return between(points[i],points[i+1],(t-points[i].t)/(points[i+1].t-points[i].t));
    }
    return {points,top,crossing,ground,sample};
  }
  return Object.freeze({shoot,inside,defaults,g,rim,radius,ball});
})();
if (typeof module!=='undefined') module.exports=Flight;
