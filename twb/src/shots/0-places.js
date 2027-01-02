// Where everything is in the opening (BLOCKING.md). One place for all shots, so that a thing never stands in two places. Metres, snow about 0, he looks to -z, x to the right.
export default C=>{const{V,mat,look,frame}=C;
  // His legs while he sits (0 to 71.5 s): knees up, feet flat on the snow, a hand's width more than shoulder wide. Capsules: from, to, thickness with cloth. legs.glb is built on the same numbers.
  C.SEAT={R:[[[.10,.11,-.12],[.18,.48,-.35],.085],[[.18,.48,-.35],[.16,.09,-.53],.078],[[.16,.05,-.50],[.175,.045,-.71],.05]],L:[[[-.10,.11,-.12],[-.21,.46,-.34],.085],[[-.21,.46,-.34],[-.18,.09,-.52],.078],[[-.18,.05,-.49],[-.20,.045,-.70],.05]]};
  // the canvas lies in front of his boots and opens from left to right; closed it is a bundle at its left end. x of the roll = to the right, z = towards him
  const g=Math.max(C.ground(.05,-.965),-.012);C.ROLL=mat([.05,g+.014,-.965],[0,0,0]);
  // the radio: first between his boots, from about 70 s on the far left corner of the canvas, beside his left elbow
  const r=C.ground(.03,-.625);C.RADIO1=mat([.03,r+.052,-.625],[-14,-10,4]);C.RADIO2=mat([-.36,g+.014+.052,-1.03],[-10,24,-4]);
  // the cigarette is pressed out here, between his boots, left of the radio
  C.STUB=[-.045,-.50];
};
