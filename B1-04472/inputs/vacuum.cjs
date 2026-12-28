'use strict';
// Independent analytic baseline. Produces all 80 rows without loading the simulator.
const {vacuumGrid, constants:{g_m_s2:g,rimHeight_m:level}}=require('./parameters.json');
const rows=[];
for(const speed of vacuumGrid.speed_m_s)
  for(const angle of vacuumGrid.angle_deg)
    for(const h of vacuumGrid.h_m){
      const u=speed*Math.cos(angle*Math.PI/180), v=speed*Math.sin(angle*Math.PI/180);
      const t=(v+Math.sqrt(v*v+2*g*h))/g;
      const disc=v*v+2*g*(h-level);
      rows.push({speed,angle,h,top:h+v*v/(2*g),time:t,range:u*t,
        descendingX:disc>0 ? u*(v+Math.sqrt(disc))/g : null});
    }
module.exports=rows;
if(require.main===module)console.log(JSON.stringify(rows,null,2));
