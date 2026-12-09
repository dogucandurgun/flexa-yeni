// Narrow entrances use one uninterrupted glass leaf and one handle.
export function doorLayout(width){
 const leaves=width<140?1:2;   // tek panellik kapı (120 cm) tek kanat (2026-12-09)
 return {leaves,panels:leaves===1?[{start:-width/2,end:width/2}]:[{start:-width/2,end:0},{start:0,end:width/2}],handles:leaves===1?[width/2-9]:[-9,9]};
}
