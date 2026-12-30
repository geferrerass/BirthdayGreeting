/* Private, original photographs provided for Jens's birthday. */
(function(root){
'use strict';
const collections=[
 {title:'Light',ids:['101510','101053','100516','100548','100709','100724','100750','100814','100900','101126','101418','101457','101549','101704','101611']},
 {title:'Time',ids:['101157','101540','100136','100228','100241','100333','100349','100406','100301','100449','100503','100540','101010','101626','101754','101557']},
 {title:'Distance',ids:['101824','100155','100429','100559','100609','100922','100939','100949','101107','101234','101400','101437','101520','101532','101655']}
];
const all=collections.flatMap(c=>c.ids);
// Start the 3D journey with clear, warmly lit photographs. Group shots stay in the gallery.
const front=['101510','100709','101157','101824','101053','101704'];
const remaining=all.filter(id=>!front.includes(id)&&!['101107','101626'].includes(id));
const flightIds=[...front,...remaining];
const positions={
 '100136':'68% 38%','100155':'54% 46%','100228':'53% 32%','100241':'62% 40%',
 '100301':'34% 46%','100333':'50% 35%','100349':'51% 38%','100406':'59% 32%',
 '100429':'69% 45%','100449':'53% 32%','100503':'65% 30%','100516':'50% 35%',
 '100540':'55% 35%','100548':'51% 38%','100559':'35% 33%','100609':'56% 40%',
 '100709':'50% 34%','100724':'50% 34%','100750':'50% 48%','100814':'50% 46%',
 '100900':'51% 46%','100922':'63% 32%','100939':'54% 46%','100949':'66% 45%',
 '101010':'48% 40%','101053':'66% 40%','101107':'56% 41%','101126':'51% 37%',
 '101157':'49% 57%','101234':'48% 43%','101400':'56% 47%','101418':'53% 46%',
 '101437':'48% 39%','101457':'63% 33%','101510':'39% 45%','101520':'43% 40%',
 '101532':'53% 44%','101540':'49% 48%','101549':'56% 41%','101557':'68% 44%',
 '101611':'39% 41%','101626':'31% 40%','101655':'66% 40%','101704':'45% 40%',
 '101754':'38% 35%','101824':'65% 40%'
};
const worldIds=['101457','101704','101611'],finalId='101053';
function url(id){return 'assets/jens/'+id+'.webp';}
function setTile(node,id){
 if(!node||!all.includes(id))return;
 node.classList.add('personal-photo');
 node.style.setProperty('--photo-url','url("'+url(id)+'")');
 node.style.setProperty('--photo-position',positions[id]||'50% 45%');
}
function setImage(node,id){
 if(!node||!all.includes(id))return;
 node.src=url(id);
 node.style.objectPosition=positions[id]||'50% 45%';
}
root.JensPhotos={collections,all,flightIds,front,worldIds,finalId,url,setTile,setImage};
if(typeof module!=='undefined'&&module.exports)module.exports=root.JensPhotos;
})(typeof window!=='undefined'?window:globalThis);
