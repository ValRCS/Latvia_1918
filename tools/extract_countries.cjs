const fs=require('fs');const topo=require('topojson-client');
const w=JSON.parse(fs.readFileSync('package/countries-10m.json'));
const f=topo.feature(w,w.objects.countries).features;
const want=['Latvia','Estonia','Lithuania','Russia','Belarus','Poland','Germany','Sweden','Finland','Denmark','Ukraine','Åland','Norway','Aland'];
const o={};for(const x of f){if(want.includes(x.properties.name))o[x.properties.name]=x.geometry}
console.log(Object.keys(o));fs.writeFileSync('raw.json',JSON.stringify(o));
