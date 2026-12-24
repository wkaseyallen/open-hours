// Country outlines (Natural Earth, public domain) and city positions (GeoNames, CC BY 4.0), written as plain JSON for world_map.py.
const fs=require('fs'),t=require('topojson-client'),w=require('world-atlas/countries-50m.json'),c=require('all-the-cities');
const g=t.feature(w,w.objects.countries).features.map(f=>({id:f.id,n:f.properties.name,p:(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>p.map(r=>r.map(q=>[+q[0].toFixed(3),+q[1].toFixed(3)])))}));
fs.writeFileSync('/tmp/shapes.json',JSON.stringify(g));const by={};for(const x of c)if(x.population>20000)(by[x.country]=by[x.country]||[]).push([+x.loc.coordinates[0].toFixed(2),+x.loc.coordinates[1].toFixed(2),x.population]);
for(const k in by)by[k]=by[k].sort((a,b)=>b[2]-a[2]).slice(0,120);fs.writeFileSync('/tmp/cities.json',JSON.stringify(by));
