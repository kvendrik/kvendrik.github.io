var hr=1;var fr=3;var Ri=0,Ci=1,Pi=2,Ii=3,Li=4,Ni=5,Di=6,Ui=7,dr=0,pr=1,mr=2;var Zi=1,Ji=2,Ki=3,ji=4,Qi=5,es=6,ts=7;var ns=300;var gr=302;var Fi=1e3,nn=1001,Oi=1002;var xr=1006;var _r=1008;var yr=1009;var br=1023;var rn=2300,In=2301,Rn=2302,Bi=2303,ki=2400,zi=2401,Vi=2402;var is="",qe="srgb",Hi="srgb-linear",Gi="linear",Cn="srgb";var sn=2e3,Wi=2001;function So(r){return ArrayBuffer.isView(r)&&!(r instanceof DataView)}function Xi(r){return document.createElementNS("http://www.w3.org/1999/xhtml",r)}var Ks={},Ln=null;function vr(r){let e=r[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=r[1];t&&t.isStackTrace?r[0]+=" "+t.getLocation():r[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return r}function Le(...r){r=vr(r);let e="THREE."+r.shift();if(Ln)Ln("warn",e,...r);else{let t=r[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...r)}}function Ee(...r){r=vr(r);let e="THREE."+r.shift();if(Ln)Ln("error",e,...r);else{let t=r[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...r)}}function Pn(...r){let e=r.join(" ");e in Ks||(Ks[e]=!0,Le(...r))}var wo={[Ri]:Ri,[Pi]:Di,[Li]:Li,[Ii]:Ni,[Ci]:Ci,[Di]:Pi,[Ui]:Ui,[Ni]:Ii},on=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let i=n[e];if(i!==void 0){let s=i.indexOf(t);s!==-1&&i.splice(s,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let i=n.slice(0);for(let s=0,o=i.length;s<o;s++)i[s].call(this,e);e.target=null}}},Pe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var xu=Math.PI/180,To=180/Math.PI;function ss(){let r=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Pe[r&255]+Pe[r>>8&255]+Pe[r>>16&255]+Pe[r>>24&255]+"-"+Pe[e&255]+Pe[e>>8&255]+"-"+Pe[e>>16&15|64]+Pe[e>>24&255]+"-"+Pe[t&63|128]+Pe[t>>8&255]+"-"+Pe[t>>16&255]+Pe[t>>24&255]+Pe[n&255]+Pe[n>>8&255]+Pe[n>>16&255]+Pe[n>>24&255]).toLowerCase()}function re(r,e,t){return Math.max(e,Math.min(t,r))}function Eo(r,e){return(r%e+e)%e}function vi(r,e,t){return(1-t)*r+t*e}var Ve=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=re(this.x,e.x,t.x),this.y=re(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=re(this.x,e,t),this.y=re(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(re(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(re(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),i=Math.sin(t),s=this.x-e.x,o=this.y-e.y;return this.x=s*n-o*i+e.x,this.y=s*i+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ye=class{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,s,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],f=n[i+3],p=s[o+0],g=s[o+1],x=s[o+2],y=s[o+3];if(f!==y||l!==p||c!==g||h!==x){let S=l*p+c*g+h*x+f*y;S<0&&(p=-p,g=-g,x=-x,y=-y,S=-S);let E=1-a;if(S<.9995){let N=Math.acos(S),V=Math.sin(N);E=Math.sin(E*N)/V,a=Math.sin(a*N)/V,l=l*E+p*a,c=c*E+g*a,h=h*E+x*a,f=f*E+y*a}else{l=l*E+p*a,c=c*E+g*a,h=h*E+x*a,f=f*E+y*a;let N=1/Math.sqrt(l*l+c*c+h*h+f*f);l*=N,c*=N,h*=N,f*=N}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=f}static multiplyQuaternionsFlat(e,t,n,i,s,o){let a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],f=s[o],p=s[o+1],g=s[o+2],x=s[o+3];return e[t]=a*x+h*f+l*g-c*p,e[t+1]=l*x+h*p+c*f-a*g,e[t+2]=c*x+h*g+a*p-l*f,e[t+3]=h*x-a*f-l*p-c*g,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,i=e._y,s=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),f=a(s/2),p=l(n/2),g=l(i/2),x=l(s/2);switch(o){case"XYZ":this._x=p*h*f+c*g*x,this._y=c*g*f-p*h*x,this._z=c*h*x+p*g*f,this._w=c*h*f-p*g*x;break;case"YXZ":this._x=p*h*f+c*g*x,this._y=c*g*f-p*h*x,this._z=c*h*x-p*g*f,this._w=c*h*f+p*g*x;break;case"ZXY":this._x=p*h*f-c*g*x,this._y=c*g*f+p*h*x,this._z=c*h*x+p*g*f,this._w=c*h*f-p*g*x;break;case"ZYX":this._x=p*h*f-c*g*x,this._y=c*g*f+p*h*x,this._z=c*h*x-p*g*f,this._w=c*h*f+p*g*x;break;case"YZX":this._x=p*h*f+c*g*x,this._y=c*g*f+p*h*x,this._z=c*h*x-p*g*f,this._w=c*h*f-p*g*x;break;case"XZY":this._x=p*h*f-c*g*x,this._y=c*g*f-p*h*x,this._z=c*h*x+p*g*f,this._w=c*h*f+p*g*x;break;default:Le("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],i=t[4],s=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],f=t[10],p=n+a+f;if(p>0){let g=.5/Math.sqrt(p+1);this._w=.25/g,this._x=(h-l)*g,this._y=(s-c)*g,this._z=(o-i)*g}else if(n>a&&n>f){let g=2*Math.sqrt(1+n-a-f);this._w=(h-l)/g,this._x=.25*g,this._y=(i+o)/g,this._z=(s+c)/g}else if(a>f){let g=2*Math.sqrt(1+a-n-f);this._w=(s-c)/g,this._x=(i+o)/g,this._y=.25*g,this._z=(l+h)/g}else{let g=2*Math.sqrt(1+f-n-a);this._w=(o-i)/g,this._x=(s+c)/g,this._y=(l+h)/g,this._z=.25*g}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(re(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,i=e._y,s=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+i*c-s*l,this._y=i*h+o*l+s*a-n*c,this._z=s*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-s*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,i=e._y,s=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,i=-i,s=-s,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+s*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+s*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},L=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(js.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(js.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6]*i,this.y=s[1]*t+s[4]*n+s[7]*i,this.z=s[2]*t+s[5]*n+s[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,s=e.elements,o=1/(s[3]*t+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*t+s[4]*n+s[8]*i+s[12])*o,this.y=(s[1]*t+s[5]*n+s[9]*i+s[13])*o,this.z=(s[2]*t+s[6]*n+s[10]*i+s[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,i=this.z,s=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*i-a*n),h=2*(a*t-s*i),f=2*(s*n-o*t);return this.x=t+l*c+o*f-a*h,this.y=n+l*h+a*c-s*f,this.z=i+l*f+s*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[4]*n+s[8]*i,this.y=s[1]*t+s[5]*n+s[9]*i,this.z=s[2]*t+s[6]*n+s[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=re(this.x,e.x,t.x),this.y=re(this.y,e.y,t.y),this.z=re(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=re(this.x,e,t),this.y=re(this.y,e,t),this.z=re(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(re(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,i=e.y,s=e.z,o=t.x,a=t.y,l=t.z;return this.x=i*l-s*a,this.y=s*o-n*l,this.z=n*a-i*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Mi.copy(this).projectOnVector(e),this.sub(Mi)}reflect(e){return this.sub(Mi.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(re(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Mi=new L,js=new Ye,J=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,i,s,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,o,a,l,c)}set(e,t,n,i,s,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=i,h[2]=a,h[3]=t,h[4]=s,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,s=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],f=n[7],p=n[2],g=n[5],x=n[8],y=i[0],S=i[3],E=i[6],N=i[1],V=i[4],P=i[7],M=i[2],U=i[5],F=i[8];return s[0]=o*y+a*N+l*M,s[3]=o*S+a*V+l*U,s[6]=o*E+a*P+l*F,s[1]=c*y+h*N+f*M,s[4]=c*S+h*V+f*U,s[7]=c*E+h*P+f*F,s[2]=p*y+g*N+x*M,s[5]=p*S+g*V+x*U,s[8]=p*E+g*P+x*F,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*s*h+n*a*l+i*s*c-i*o*l}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],f=h*o-a*c,p=a*l-h*s,g=c*s-o*l,x=t*f+n*p+i*g;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/x;return e[0]=f*y,e[1]=(i*c-h*n)*y,e[2]=(a*n-i*o)*y,e[3]=p*y,e[4]=(h*t-i*l)*y,e[5]=(i*s-a*t)*y,e[6]=g*y,e[7]=(n*l-c*t)*y,e[8]=(o*t-n*s)*y,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,s,o,a){let l=Math.cos(s),c=Math.sin(s);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-i*c,i*l,-i*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return Pn("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Si.makeScale(e,t)),this}rotate(e){return Pn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Si.makeRotation(-e)),this}translate(e,t){return Pn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Si.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Si=new J,Qs=new J().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),er=new J().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ao(){let r={enabled:!0,workingColorSpace:Hi,spaces:{},convert:function(i,s,o){return this.enabled===!1||s===o||!s||!o||(this.spaces[s].transfer===Cn&&(i.r=ct(i.r),i.g=ct(i.g),i.b=ct(i.b)),this.spaces[s].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Cn&&(i.r=Wt(i.r),i.g=Wt(i.g),i.b=Wt(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===is?Gi:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return r.define({[Hi]:{primaries:e,whitePoint:n,transfer:Gi,toXYZ:Qs,fromXYZ:er,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:qe},outputColorSpaceConfig:{drawingBufferColorSpace:qe}},[qe]:{primaries:e,whitePoint:n,transfer:Cn,toXYZ:Qs,fromXYZ:er,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:qe}}}),r}var Xe=Ao();function ct(r){return r<.04045?r*.0773993808:Math.pow(r*.9478672986+.0521327014,2.4)}function Wt(r){return r<.0031308?r*12.92:1.055*Math.pow(r,.41666)-.055}var kt,Nn=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{kt===void 0&&(kt=Xi("canvas")),kt.width=e.width,kt.height=e.height;let i=kt.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=kt}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Xi("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let i=n.getImageData(0,0,e.width,e.height),s=i.data;for(let o=0;o<s.length;o++)s[o]=ct(s[o]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ct(t[n]/255)*255):t[n]=ct(t[n]);return{data:t,width:e.width,height:e.height}}else return Le("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},Ro=0,Dn=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Ro++}),this.uuid=ss(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?s.push(wi(i[o].image)):s.push(wi(i[o]))}else s=wi(i);n.url=s}return t||(e.images[this.uuid]=n),n}};function wi(r){return typeof HTMLImageElement<"u"&&r instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&r instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&r instanceof ImageBitmap?Nn.getDataURL(r):r.data?{data:Array.from(r.data),width:r.width,height:r.height,type:r.data.constructor.name}:(Le("Texture: Unable to serialize Texture."),{})}var Co=0,Ti=new L,Xt=class r extends on{constructor(e=r.DEFAULT_IMAGE,t=r.DEFAULT_MAPPING,n=nn,i=nn,s=xr,o=_r,a=br,l=yr,c=r.DEFAULT_ANISOTROPY,h=is){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Co++}),this.uuid=ss(),this.name="",this.source=new Dn(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Ve(0,0),this.repeat=new Ve(1,1),this.center=new Ve(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new J,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ti).x}get height(){return this.source.getSize(Ti).y}get depth(){return this.source.getSize(Ti).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){Le(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let i=this[t];if(i===void 0){Le(`Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==ns)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Fi:e.x=e.x-Math.floor(e.x);break;case nn:e.x=e.x<0?0:1;break;case Oi:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Fi:e.y=e.y-Math.floor(e.y);break;case nn:e.y=e.y<0?0:1;break;case Oi:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Xt.DEFAULT_IMAGE=null;Xt.DEFAULT_MAPPING=ns;Xt.DEFAULT_ANISOTROPY=1;var qi=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,i=1){this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,s=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*i+o[12]*s,this.y=o[1]*t+o[5]*n+o[9]*i+o[13]*s,this.z=o[2]*t+o[6]*n+o[10]*i+o[14]*s,this.w=o[3]*t+o[7]*n+o[11]*i+o[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,s,l=e.elements,c=l[0],h=l[4],f=l[8],p=l[1],g=l[5],x=l[9],y=l[2],S=l[6],E=l[10];if(Math.abs(h-p)<.01&&Math.abs(f-y)<.01&&Math.abs(x-S)<.01){if(Math.abs(h+p)<.1&&Math.abs(f+y)<.1&&Math.abs(x+S)<.1&&Math.abs(c+g+E-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let V=(c+1)/2,P=(g+1)/2,M=(E+1)/2,U=(h+p)/4,F=(f+y)/4,q=(x+S)/4;return V>P&&V>M?V<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(V),i=U/n,s=F/n):P>M?P<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(P),n=U/i,s=q/i):M<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(M),n=F/s,i=q/s),this.set(n,i,s,t),this}let N=Math.sqrt((S-x)*(S-x)+(f-y)*(f-y)+(p-h)*(p-h));return Math.abs(N)<.001&&(N=1),this.x=(S-x)/N,this.y=(f-y)/N,this.z=(p-h)/N,this.w=Math.acos((c+g+E-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=re(this.x,e.x,t.x),this.y=re(this.y,e.y,t.y),this.z=re(this.z,e.z,t.z),this.w=re(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=re(this.x,e,t),this.y=re(this.y,e,t),this.z=re(this.z,e,t),this.w=re(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(re(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Ae=class r{static{this.prototype.isMatrix4=!0}constructor(e,t,n,i,s,o,a,l,c,h,f,p,g,x,y,S){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,o,a,l,c,h,f,p,g,x,y,S)}set(e,t,n,i,s,o,a,l,c,h,f,p,g,x,y,S){let E=this.elements;return E[0]=e,E[4]=t,E[8]=n,E[12]=i,E[1]=s,E[5]=o,E[9]=a,E[13]=l,E[2]=c,E[6]=h,E[10]=f,E[14]=p,E[3]=g,E[7]=x,E[11]=y,E[15]=S,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new r().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,i=1/zt.setFromMatrixColumn(e,0).length(),s=1/zt.setFromMatrixColumn(e,1).length(),o=1/zt.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*s,t[5]=n[5]*s,t[6]=n[6]*s,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,i=e.y,s=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(s),f=Math.sin(s);if(e.order==="XYZ"){let p=o*h,g=o*f,x=a*h,y=a*f;t[0]=l*h,t[4]=-l*f,t[8]=c,t[1]=g+x*c,t[5]=p-y*c,t[9]=-a*l,t[2]=y-p*c,t[6]=x+g*c,t[10]=o*l}else if(e.order==="YXZ"){let p=l*h,g=l*f,x=c*h,y=c*f;t[0]=p+y*a,t[4]=x*a-g,t[8]=o*c,t[1]=o*f,t[5]=o*h,t[9]=-a,t[2]=g*a-x,t[6]=y+p*a,t[10]=o*l}else if(e.order==="ZXY"){let p=l*h,g=l*f,x=c*h,y=c*f;t[0]=p-y*a,t[4]=-o*f,t[8]=x+g*a,t[1]=g+x*a,t[5]=o*h,t[9]=y-p*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let p=o*h,g=o*f,x=a*h,y=a*f;t[0]=l*h,t[4]=x*c-g,t[8]=p*c+y,t[1]=l*f,t[5]=y*c+p,t[9]=g*c-x,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let p=o*l,g=o*c,x=a*l,y=a*c;t[0]=l*h,t[4]=y-p*f,t[8]=x*f+g,t[1]=f,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=g*f+x,t[10]=p-y*f}else if(e.order==="XZY"){let p=o*l,g=o*c,x=a*l,y=a*c;t[0]=l*h,t[4]=-f,t[8]=c*h,t[1]=p*f+y,t[5]=o*h,t[9]=g*f-x,t[2]=x*f-g,t[6]=a*h,t[10]=y*f+p}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Po,e,Io)}lookAt(e,t,n){let i=this.elements;return ze.subVectors(e,t),ze.lengthSq()===0&&(ze.z=1),ze.normalize(),pt.crossVectors(n,ze),pt.lengthSq()===0&&(Math.abs(n.z)===1?ze.x+=1e-4:ze.z+=1e-4,ze.normalize(),pt.crossVectors(n,ze)),pt.normalize(),wn.crossVectors(ze,pt),i[0]=pt.x,i[4]=wn.x,i[8]=ze.x,i[1]=pt.y,i[5]=wn.y,i[9]=ze.y,i[2]=pt.z,i[6]=wn.z,i[10]=ze.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,s=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],f=n[5],p=n[9],g=n[13],x=n[2],y=n[6],S=n[10],E=n[14],N=n[3],V=n[7],P=n[11],M=n[15],U=i[0],F=i[4],q=i[8],j=i[12],oe=i[1],ae=i[5],ce=i[9],de=i[13],be=i[2],D=i[6],W=i[10],Y=i[14],Q=i[3],G=i[7],he=i[11],$=i[15];return s[0]=o*U+a*oe+l*be+c*Q,s[4]=o*F+a*ae+l*D+c*G,s[8]=o*q+a*ce+l*W+c*he,s[12]=o*j+a*de+l*Y+c*$,s[1]=h*U+f*oe+p*be+g*Q,s[5]=h*F+f*ae+p*D+g*G,s[9]=h*q+f*ce+p*W+g*he,s[13]=h*j+f*de+p*Y+g*$,s[2]=x*U+y*oe+S*be+E*Q,s[6]=x*F+y*ae+S*D+E*G,s[10]=x*q+y*ce+S*W+E*he,s[14]=x*j+y*de+S*Y+E*$,s[3]=N*U+V*oe+P*be+M*Q,s[7]=N*F+V*ae+P*D+M*G,s[11]=N*q+V*ce+P*W+M*he,s[15]=N*j+V*de+P*Y+M*$,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],i=e[8],s=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],f=e[6],p=e[10],g=e[14],x=e[3],y=e[7],S=e[11],E=e[15],N=l*g-c*p,V=a*g-c*f,P=a*p-l*f,M=o*g-c*h,U=o*p-l*h,F=o*f-a*h;return t*(y*N-S*V+E*P)-n*(x*N-S*M+E*U)+i*(x*V-y*M+E*F)-s*(x*P-y*U+S*F)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],i=e[8],s=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(s*h-a*l)+i*(s*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],f=e[9],p=e[10],g=e[11],x=e[12],y=e[13],S=e[14],E=e[15],N=t*a-n*o,V=t*l-i*o,P=t*c-s*o,M=n*l-i*a,U=n*c-s*a,F=i*c-s*l,q=h*y-f*x,j=h*S-p*x,oe=h*E-g*x,ae=f*S-p*y,ce=f*E-g*y,de=p*E-g*S,be=N*de-V*ce+P*ae+M*oe-U*j+F*q;if(be===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let D=1/be;return e[0]=(a*de-l*ce+c*ae)*D,e[1]=(i*ce-n*de-s*ae)*D,e[2]=(y*F-S*U+E*M)*D,e[3]=(p*U-f*F-g*M)*D,e[4]=(l*oe-o*de-c*j)*D,e[5]=(t*de-i*oe+s*j)*D,e[6]=(S*P-x*F-E*V)*D,e[7]=(h*F-p*P+g*V)*D,e[8]=(o*ce-a*oe+c*q)*D,e[9]=(n*oe-t*ce-s*q)*D,e[10]=(x*U-y*P+E*N)*D,e[11]=(f*P-h*U-g*N)*D,e[12]=(a*j-o*ae-l*q)*D,e[13]=(t*ae-n*j+i*q)*D,e[14]=(y*V-x*M-S*N)*D,e[15]=(h*M-f*V+p*N)*D,this}scale(e){let t=this.elements,n=e.x,i=e.y,s=e.z;return t[0]*=n,t[4]*=i,t[8]*=s,t[1]*=n,t[5]*=i,t[9]*=s,t[2]*=n,t[6]*=i,t[10]*=s,t[3]*=n,t[7]*=i,t[11]*=s,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),i=Math.sin(t),s=1-n,o=e.x,a=e.y,l=e.z,c=s*o,h=s*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,s*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,s,o){return this.set(1,n,s,0,e,1,o,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){let i=this.elements,s=t._x,o=t._y,a=t._z,l=t._w,c=s+s,h=o+o,f=a+a,p=s*c,g=s*h,x=s*f,y=o*h,S=o*f,E=a*f,N=l*c,V=l*h,P=l*f,M=n.x,U=n.y,F=n.z;return i[0]=(1-(y+E))*M,i[1]=(g+P)*M,i[2]=(x-V)*M,i[3]=0,i[4]=(g-P)*U,i[5]=(1-(p+E))*U,i[6]=(S+N)*U,i[7]=0,i[8]=(x+V)*F,i[9]=(S-N)*F,i[10]=(1-(p+y))*F,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){let i=this.elements;e.x=i[12],e.y=i[13],e.z=i[14];let s=this.determinantAffine();if(s===0)return n.set(1,1,1),t.identity(),this;let o=zt.set(i[0],i[1],i[2]).length(),a=zt.set(i[4],i[5],i[6]).length(),l=zt.set(i[8],i[9],i[10]).length();s<0&&(o=-o),Qe.copy(this);let c=1/o,h=1/a,f=1/l;return Qe.elements[0]*=c,Qe.elements[1]*=c,Qe.elements[2]*=c,Qe.elements[4]*=h,Qe.elements[5]*=h,Qe.elements[6]*=h,Qe.elements[8]*=f,Qe.elements[9]*=f,Qe.elements[10]*=f,t.setFromRotationMatrix(Qe),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,i,s,o,a=sn,l=!1){let c=this.elements,h=2*s/(t-e),f=2*s/(n-i),p=(t+e)/(t-e),g=(n+i)/(n-i),x,y;if(l)x=s/(o-s),y=o*s/(o-s);else if(a===sn)x=-(o+s)/(o-s),y=-2*o*s/(o-s);else if(a===Wi)x=-o/(o-s),y=-o*s/(o-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=p,c[12]=0,c[1]=0,c[5]=f,c[9]=g,c[13]=0,c[2]=0,c[6]=0,c[10]=x,c[14]=y,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,i,s,o,a=sn,l=!1){let c=this.elements,h=2/(t-e),f=2/(n-i),p=-(t+e)/(t-e),g=-(n+i)/(n-i),x,y;if(l)x=1/(o-s),y=o/(o-s);else if(a===sn)x=-2/(o-s),y=-(o+s)/(o-s);else if(a===Wi)x=-1/(o-s),y=-s/(o-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=p,c[1]=0,c[5]=f,c[9]=0,c[13]=g,c[2]=0,c[6]=0,c[10]=x,c[14]=y,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},zt=new L,Qe=new Ae,Po=new L(0,0,0),Io=new L(1,1,1),pt=new L,wn=new L,ze=new L,tr=new Ae,nr=new Ye,an=class r{constructor(e=0,t=0,n=0,i=r.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let i=e.elements,s=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],f=i[2],p=i[6],g=i[10];switch(t){case"XYZ":this._y=Math.asin(re(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,g),this._z=Math.atan2(-o,s)):(this._x=Math.atan2(p,c),this._z=0);break;case"YXZ":this._x=Math.asin(-re(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,g),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-f,s),this._z=0);break;case"ZXY":this._x=Math.asin(re(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-f,g),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-re(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(p,g),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(re(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-f,s)):(this._x=0,this._y=Math.atan2(a,g));break;case"XZY":this._z=Math.asin(-re(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(p,c),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-h,g),this._y=0);break;default:Le("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return tr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(tr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return nr.setFromEuler(this),this.setFromQuaternion(nr,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};an.DEFAULT_ORDER="XYZ";var Un=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Lo=0,ir=new L,Vt=new Ye,lt=new Ae,Tn=new L,tn=new L,No=new L,Do=new Ye,sr=new L(1,0,0),rr=new L(0,1,0),or=new L(0,0,1),ar={type:"added"},Uo={type:"removed"},Ht={type:"childadded",child:null},Ei={type:"childremoved",child:null},qt=class r extends on{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Lo++}),this.uuid=ss(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=r.DEFAULT_UP.clone();let e=new L,t=new an,n=new Ye,i=new L(1,1,1);function s(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(s),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Ae},normalMatrix:{value:new J}}),this.matrix=new Ae,this.matrixWorld=new Ae,this.matrixAutoUpdate=r.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=r.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Un,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Vt.setFromAxisAngle(e,t),this.quaternion.multiply(Vt),this}rotateOnWorldAxis(e,t){return Vt.setFromAxisAngle(e,t),this.quaternion.premultiply(Vt),this}rotateX(e){return this.rotateOnAxis(sr,e)}rotateY(e){return this.rotateOnAxis(rr,e)}rotateZ(e){return this.rotateOnAxis(or,e)}translateOnAxis(e,t){return ir.copy(e).applyQuaternion(this.quaternion),this.position.add(ir.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(sr,e)}translateY(e){return this.translateOnAxis(rr,e)}translateZ(e){return this.translateOnAxis(or,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(lt.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Tn.copy(e):Tn.set(e,t,n);let i=this.parent;this.updateWorldMatrix(!0,!1),tn.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?lt.lookAt(tn,Tn,this.up):lt.lookAt(Tn,tn,this.up),this.quaternion.setFromRotationMatrix(lt),i&&(lt.extractRotation(i.matrixWorld),Vt.setFromRotationMatrix(lt),this.quaternion.premultiply(Vt.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ee("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ar),Ht.child=e,this.dispatchEvent(Ht),Ht.child=null):Ee("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Uo),Ei.child=e,this.dispatchEvent(Ei),Ei.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),lt.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),lt.multiply(e.parent.matrixWorld)),e.applyMatrix4(lt),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ar),Ht.child=e,this.dispatchEvent(Ht),Ht.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let i=this.children;for(let s=0,o=i.length;s<o;s++)i[s].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(tn,e,No),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(tn,Do,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,i=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*n-s[8]*i,s[13]+=n-s[1]*t-s[5]*n-s[9]*i,s[14]+=i-s[2]*t-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let s=this.children;for(let o=0,a=s.length;o<a;o++)s[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let f=l[c];s(e.shapes,f)}else s(e.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(s(e.materials,this.material[l]));i.material=a}else i.material=s(e.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(s(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),f=o(e.shapes),p=o(e.skeletons),g=o(e.animations),x=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),f.length>0&&(n.shapes=f),p.length>0&&(n.skeletons=p),g.length>0&&(n.animations=g),x.length>0&&(n.nodes=x)}return n.object=i,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let i=e.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};qt.DEFAULT_UP=new L(0,1,0);qt.DEFAULT_MATRIX_AUTO_UPDATE=!0;qt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Mr={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},mt={h:0,s:0,l:0},En={h:0,s:0,l:0};function Ai(r,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?r+(e-r)*6*t:t<1/2?e:t<2/3?r+(e-r)*6*(2/3-t):r}var Re=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=qe){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Xe.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=Xe.workingColorSpace){return this.r=e,this.g=t,this.b=n,Xe.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=Xe.workingColorSpace){if(e=Eo(e,1),t=re(t,0,1),n=re(n,0,1),t===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+t):n+t-n*t,o=2*n-s;this.r=Ai(o,s,e+1/3),this.g=Ai(o,s,e),this.b=Ai(o,s,e-1/3)}return Xe.colorSpaceToWorking(this,i),this}setStyle(e,t=qe){function n(s){s!==void 0&&parseFloat(s)<1&&Le("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let s,o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,t);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:Le("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){let s=i[1],o=s.length;if(o===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(s,16),t);Le("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=qe){let n=Mr[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Le("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ct(e.r),this.g=ct(e.g),this.b=ct(e.b),this}copyLinearToSRGB(e){return this.r=Wt(e.r),this.g=Wt(e.g),this.b=Wt(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=qe){return Xe.workingToColorSpace(Ie.copy(this),e),Math.round(re(Ie.r*255,0,255))*65536+Math.round(re(Ie.g*255,0,255))*256+Math.round(re(Ie.b*255,0,255))}getHexString(e=qe){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Xe.workingColorSpace){Xe.workingToColorSpace(Ie.copy(this),t);let n=Ie.r,i=Ie.g,s=Ie.b,o=Math.max(n,i,s),a=Math.min(n,i,s),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let f=o-a;switch(c=h<=.5?f/(o+a):f/(2-o-a),o){case n:l=(i-s)/f+(i<s?6:0);break;case i:l=(s-n)/f+2;break;case s:l=(n-i)/f+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=Xe.workingColorSpace){return Xe.workingToColorSpace(Ie.copy(this),t),e.r=Ie.r,e.g=Ie.g,e.b=Ie.b,e}getStyle(e=qe){Xe.workingToColorSpace(Ie.copy(this),e);let t=Ie.r,n=Ie.g,i=Ie.b;return e!==qe?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(mt),this.setHSL(mt.h+e,mt.s+t,mt.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(mt),e.getHSL(En);let n=vi(mt.h,En.h,t),i=vi(mt.s,En.s,t),s=vi(mt.l,En.l,t);return this.setHSL(n,i,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,i=this.b,s=e.elements;return this.r=s[0]*t+s[3]*n+s[6]*i,this.g=s[1]*t+s[4]*n+s[7]*i,this.b=s[2]*t+s[5]*n+s[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ie=new Re;Re.NAMES=Mr;function Sr(r){let e={};for(let t in r){e[t]={};for(let n in r[t]){let i=r[t][n];if(lr(i))i.isRenderTargetTexture?(Le("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone();else if(Array.isArray(i))if(lr(i[0])){let s=[];for(let o=0,a=i.length;o<a;o++)s[o]=i[o].clone();e[t][n]=s}else e[t][n]=i.slice();else e[t][n]=i}}return e}function De(r){let e={};for(let t=0;t<r.length;t++){let n=Sr(r[t]);for(let i in n)e[i]=n[i]}return e}function lr(r){return r&&(r.isColor||r.isMatrix3||r.isMatrix4||r.isVector2||r.isVector3||r.isVector4||r.isTexture||r.isQuaternion)}function Gt(r,e){return!r||r.constructor===e?r:typeof e.BYTES_PER_ELEMENT=="number"?new e(r):Array.prototype.slice.call(r)}function An(r){return r!==void 0&&r.inTangents!==void 0&&r.outTangents!==void 0}var gt=class{constructor(e,t,n,i){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,i=t[n],s=t[n-1];n:{e:{let o;t:{i:if(!(e<i)){for(let a=n+2;;){if(i===void 0){if(e<s)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(s=i,i=t[++n],e<i)break e}o=t.length;break t}if(!(e>=s)){let a=t[1];e<a&&(n=2,s=a);for(let l=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=s,s=t[--n-1],e>=s)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(i=t[n],s=t[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,e,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=e*i;for(let o=0;o!==i;++o)t[o]=n[s+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Fn=class extends gt{constructor(e,t,n,i){super(e,t,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ki,endingEnd:ki}}intervalChanged_(e,t,n){let i=this.parameterPositions,s=e-2,o=e+1,a=i[s],l=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case zi:s=e,a=2*t-n;break;case Vi:s=i.length-2,a=t+i[s]-i[s+1];break;default:s=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case zi:o=e,l=2*n-t;break;case Vi:o=1,l=n+i[1]-i[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=s*h,this._offsetNext=o*h}interpolate_(e,t,n,i){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,f=this._offsetNext,p=this._weightPrev,g=this._weightNext,x=(n-t)/(i-t),y=x*x,S=y*x,E=-p*S+2*p*y-p*x,N=(1+p)*S+(-1.5-2*p)*y+(-.5+p)*x+1,V=(-1-g)*S+(1.5+g)*y+.5*x,P=g*S-g*y;for(let M=0;M!==a;++M)s[M]=E*o[h+M]+N*o[c+M]+V*o[l+M]+P*o[f+M];return s}},On=class extends gt{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(i-t),f=1-h;for(let p=0;p!==a;++p)s[p]=o[c+p]*f+o[l+p]*h;return s}},Bn=class extends gt{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e){return this.copySampleValue_(e-1)}},kn=class extends gt{interpolate_(e,t,n,i){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,f=this.outTangents;if(!h||!f){let x=(n-t)/(i-t),y=1-x;for(let S=0;S!==a;++S)s[S]=o[c+S]*y+o[l+S]*x;return s}let p=a*2,g=e-1;for(let x=0;x!==a;++x){let y=o[c+x],S=o[l+x],E=g*p+x*2,N=f[E],V=f[E+1],P=e*p+x*2,M=h[P],U=h[P+1],F=Oo(n,t,N,M,i);s[x]=wr(F,y,V,U,S)}return s}};function wr(r,e,t,n,i){let s=1-r;return s*s*s*e+3*s*s*r*t+3*s*r*r*n+r*r*r*i}function Fo(r,e,t,n,i){let s=1-r;return 3*s*s*(t-e)+6*s*r*(n-t)+3*r*r*(i-n)}function Oo(r,e,t,n,i){let s=(r-e)/(i-e);for(let o=0;o<8;o++){let a=wr(s,e,t,n,i)-r;if(Math.abs(a)<1e-10)break;let l=Fo(s,e,t,n,i);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-a/l))}return s}var He=class{constructor(e,t,n,i){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Gt(t,this.TimeBufferType),this.values=Gt(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Gt(e.times,Array),values:Gt(e.values,Array)};let i=e.getInterpolation();i!==e.DefaultInterpolation&&(n.interpolation=i),An(e.settings)&&(n.settings={inTangents:Gt(e.settings.inTangents,Array),outTangents:Gt(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Bn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new On(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Fn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new kn(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case rn:t=this.InterpolantFactoryMethodDiscrete;break;case In:t=this.InterpolantFactoryMethodLinear;break;case Rn:t=this.InterpolantFactoryMethodSmooth;break;case Bi:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Le("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return rn;case this.InterpolantFactoryMethodLinear:return In;case this.InterpolantFactoryMethodSmooth:return Rn;case this.InterpolantFactoryMethodBezier:return Bi}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]+=e;An(this.settings)&&(cr(this.settings.inTangents,e),cr(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]*=e;An(this.settings)&&(ur(this.settings.inTangents,e),ur(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,i=n.length,s=0,o=i-1;for(;s!==i&&n[s]<e;)++s;for(;o!==-1&&n[o]>t;)--o;if(++o,s!==0||o!==i){s>=o&&(o=Math.max(o,1),s=o-1);let a=this.getValueSize();this.times=n.slice(s,o),this.values=this.values.slice(s*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ee("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,i=this.values,s=n.length;s===0&&(Ee("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==s;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Ee("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){Ee("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(i!==void 0&&So(i))for(let a=0,l=i.length;a!==l;++a){let c=i[a];if(isNaN(c)){Ee("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Rn,s=e.length-1,o=1;for(let a=1;a<s;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(i)l=!0;else{let f=a*n,p=f-n,g=f+n;for(let x=0;x!==n;++x){let y=t[f+x];if(y!==t[p+x]||y!==t[g+x]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let f=a*n,p=o*n;for(let g=0;g!==n;++g)t[p+g]=t[f+g]}++o}}if(s>0){e[o]=e[s];for(let a=s*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,i=new n(this.name,e,t);return i.createInterpolant=this.createInterpolant,An(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function cr(r,e){for(let t=0,n=r.length;t!==n;t+=2)r[t]+=e}function ur(r,e){for(let t=0,n=r.length;t!==n;t+=2)r[t]*=e}He.prototype.ValueTypeName="";He.prototype.TimeBufferType=Float32Array;He.prototype.ValueBufferType=Float32Array;He.prototype.DefaultInterpolation=In;var xt=class extends He{constructor(e,t,n){super(e,t,n)}};xt.prototype.ValueTypeName="bool";xt.prototype.ValueBufferType=Array;xt.prototype.DefaultInterpolation=rn;xt.prototype.InterpolantFactoryMethodLinear=void 0;xt.prototype.InterpolantFactoryMethodSmooth=void 0;var zn=class extends He{constructor(e,t,n,i){super(e,t,n,i)}};zn.prototype.ValueTypeName="color";var Vn=class extends He{constructor(e,t,n,i){super(e,t,n,i)}};Vn.prototype.ValueTypeName="number";var Hn=class extends gt{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let s=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(i-t),c=e*a;for(let h=c+a;c!==h;c+=4)Ye.slerpFlat(s,0,o,c-a,o,c,l);return s}},ln=class extends He{constructor(e,t,n,i){super(e,t,n,i)}InterpolantFactoryMethodLinear(e){return new Hn(this.times,this.values,this.getValueSize(),e)}};ln.prototype.ValueTypeName="quaternion";ln.prototype.InterpolantFactoryMethodSmooth=void 0;var _t=class extends He{constructor(e,t,n){super(e,t,n)}};_t.prototype.ValueTypeName="string";_t.prototype.ValueBufferType=Array;_t.prototype.DefaultInterpolation=rn;_t.prototype.InterpolantFactoryMethodLinear=void 0;_t.prototype.InterpolantFactoryMethodSmooth=void 0;var Gn=class extends He{constructor(e,t,n,i){super(e,t,n,i)}};Gn.prototype.ValueTypeName="vector";var Wn=class{constructor(e,t,n){let i=this,s=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,s===!1&&i.onStart!==void 0&&i.onStart(h,o,a),s=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,a),o===a&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,f){return c.push(h,f),this},this.removeHandler=function(h){let f=c.indexOf(h);return f!==-1&&c.splice(f,2),this},this.getHandler=function(h){for(let f=0,p=c.length;f<p;f+=2){let g=c[f],x=c[f+1];if(g.global&&(g.lastIndex=0),g.test(h))return x}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Tr=new Wn,Xn=class{constructor(e){this.manager=e!==void 0?e:Tr,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(i,s){n.load(e,i,t,s)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Xn.DEFAULT_MATERIAL_NAME="__DEFAULT";var rs="\\[\\]\\.:\\/",Bo=new RegExp("["+rs+"]","g"),os="[^"+rs+"]",ko="[^"+rs.replace("\\.","")+"]",zo=/((?:WC+[\/:])*)/.source.replace("WC",os),Vo=/(WCOD+)?/.source.replace("WCOD",ko),Ho=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",os),Go=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",os),Wo=new RegExp("^"+zo+Vo+Ho+Go+"$"),Xo=["material","materials","bones","map"],Yi=class{constructor(e,t,n){let i=n||ye.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,i)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},ye=class r{constructor(e,t,n){this.path=t,this.parsedPath=n||r.parseTrackName(t),this.node=r.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new r.Composite(e,t,n):new r(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Bo,"")}static parseTrackName(e){let t=Wo.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);Xo.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(s){for(let o=0;o<s.length;o++){let a=s[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},i=n(e.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)e[t++]=n[i]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,i=t.propertyName,s=t.propertyIndex;if(e||(e=r.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){Le("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Ee("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Ee("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Ee("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Ee("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Ee("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Ee("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Ee("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[i];if(o===void 0){let c=t.nodeName;Ee("PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!e.geometry){Ee("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Ee("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[s]!==void 0&&(s=e.morphTargetDictionary[s])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=s}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ye.Composite=Yi;ye.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ye.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ye.prototype.GetterByBindingType=[ye.prototype._getValue_direct,ye.prototype._getValue_array,ye.prototype._getValue_arrayElement,ye.prototype._getValue_toArray];ye.prototype.SetterByBindingTypeAndVersioning=[[ye.prototype._setValue_direct,ye.prototype._setValue_direct_setNeedsUpdate,ye.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ye.prototype._setValue_array,ye.prototype._setValue_array_setNeedsUpdate,ye.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ye.prototype._setValue_arrayElement,ye.prototype._setValue_arrayElement_setNeedsUpdate,ye.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ye.prototype._setValue_fromArray,ye.prototype._setValue_fromArray_setNeedsUpdate,ye.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var _u=new Float32Array(1);var $i=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,i){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,i){let s=this.elements;return s[0]=e,s[2]=t,s[1]=n,s[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Le("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var qo=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Yo=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,$o=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Zo=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Jo=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ko=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,jo=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Qo=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ea=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,ta=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,na=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,ia=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,sa=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,ra=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,oa=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,aa=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,la=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,ca=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ua=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,ha=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,fa=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,da=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,pa=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,ma=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,ga=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,xa=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,_a=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,ya=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ba=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,va="gl_FragColor = linearToOutputTexel( gl_FragColor );",Ma=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Sa=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,wa=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Ta=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Ea=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Aa=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Ra=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Ca=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Pa=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Ia=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,La=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Na=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Da=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Ua=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Fa=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,Oa=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Ba=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ka=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,za=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Va=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Ha=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Ga=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Wa=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Xa=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,qa=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Ya=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,$a=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Za=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ja=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ka=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,ja=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Qa=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,el=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,tl=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,nl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,il=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,sl=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,rl=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ol=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,al=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,ll=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,cl=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,ul=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,hl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,fl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,dl=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,pl=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ml=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,gl=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,xl=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,_l=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,yl=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,bl=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,vl=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Ml=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Sl=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,wl=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Tl=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,El=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Al=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Rl=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Cl=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,Pl=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Il=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Ll=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Nl=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Dl=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Ul=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Fl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ol=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Bl=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,kl=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,zl=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Vl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Hl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Gl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Wl=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Xl=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,ql=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Yl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,$l=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Zl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Jl=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Kl=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,jl=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Ql=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,ec=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,tc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,nc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ic=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sc=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,rc=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,oc=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ac=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,lc=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,cc=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,uc=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,hc=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,fc=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,dc=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,pc=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,mc=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,gc=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xc=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,_c=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,yc=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,bc=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,vc=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Mc=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Sc=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,wc=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ne={alphahash_fragment:qo,alphahash_pars_fragment:Yo,alphamap_fragment:$o,alphamap_pars_fragment:Zo,alphatest_fragment:Jo,alphatest_pars_fragment:Ko,aomap_fragment:jo,aomap_pars_fragment:Qo,batching_pars_vertex:ea,batching_vertex:ta,begin_vertex:na,beginnormal_vertex:ia,bsdfs:sa,iridescence_fragment:ra,bumpmap_pars_fragment:oa,clipping_planes_fragment:aa,clipping_planes_pars_fragment:la,clipping_planes_pars_vertex:ca,clipping_planes_vertex:ua,color_fragment:ha,color_pars_fragment:fa,color_pars_vertex:da,color_vertex:pa,common:ma,defaultnormal_vertex:ga,displacementmap_pars_vertex:xa,displacementmap_vertex:_a,emissivemap_fragment:ya,emissivemap_pars_fragment:ba,colorspace_fragment:va,colorspace_pars_fragment:Ma,envmap_fragment:Sa,envmap_common_pars_fragment:wa,envmap_pars_fragment:Ta,envmap_pars_vertex:Ea,envmap_physical_pars_fragment:Oa,envmap_vertex:Aa,fog_vertex:Ra,fog_pars_vertex:Ca,fog_fragment:Pa,fog_pars_fragment:Ia,gradientmap_pars_fragment:La,lightmap_pars_fragment:Na,lights_lambert_fragment:Da,lights_lambert_pars_fragment:Ua,lights_pars_begin:Fa,lights_toon_fragment:Ba,lights_toon_pars_fragment:ka,lights_phong_fragment:za,lights_phong_pars_fragment:Va,lights_physical_fragment:Ha,lights_physical_pars_fragment:Ga,lights_fragment_begin:Wa,lights_fragment_maps:Xa,lights_fragment_end:qa,lightprobes_pars_fragment:Ya,logdepthbuf_fragment:$a,logdepthbuf_pars_fragment:Za,logdepthbuf_pars_vertex:Ja,logdepthbuf_vertex:Ka,map_fragment:ja,map_pars_fragment:Qa,map_particle_fragment:el,map_particle_pars_fragment:tl,metalnessmap_fragment:nl,metalnessmap_pars_fragment:il,morphinstance_vertex:sl,morphcolor_vertex:rl,morphnormal_vertex:ol,morphtarget_pars_vertex:al,morphtarget_vertex:ll,normal_fragment_begin:cl,normal_fragment_maps:ul,normal_pars_fragment:hl,normal_pars_vertex:fl,normal_vertex:dl,normalmap_pars_fragment:pl,clearcoat_normal_fragment_begin:ml,clearcoat_normal_fragment_maps:gl,clearcoat_pars_fragment:xl,iridescence_pars_fragment:_l,opaque_fragment:yl,packing:bl,premultiplied_alpha_fragment:vl,project_vertex:Ml,dithering_fragment:Sl,dithering_pars_fragment:wl,roughnessmap_fragment:Tl,roughnessmap_pars_fragment:El,shadowmap_pars_fragment:Al,shadowmap_pars_vertex:Rl,shadowmap_vertex:Cl,shadowmask_pars_fragment:Pl,skinbase_vertex:Il,skinning_pars_vertex:Ll,skinning_vertex:Nl,skinnormal_vertex:Dl,specularmap_fragment:Ul,specularmap_pars_fragment:Fl,tonemapping_fragment:Ol,tonemapping_pars_fragment:Bl,transmission_fragment:kl,transmission_pars_fragment:zl,uv_pars_fragment:Vl,uv_pars_vertex:Hl,uv_vertex:Gl,worldpos_vertex:Wl,background_vert:Xl,background_frag:ql,backgroundCube_vert:Yl,backgroundCube_frag:$l,cube_vert:Zl,cube_frag:Jl,depth_vert:Kl,depth_frag:jl,distance_vert:Ql,distance_frag:ec,equirect_vert:tc,equirect_frag:nc,linedashed_vert:ic,linedashed_frag:sc,meshbasic_vert:rc,meshbasic_frag:oc,meshlambert_vert:ac,meshlambert_frag:lc,meshmatcap_vert:cc,meshmatcap_frag:uc,meshnormal_vert:hc,meshnormal_frag:fc,meshphong_vert:dc,meshphong_frag:pc,meshphysical_vert:mc,meshphysical_frag:gc,meshtoon_vert:xc,meshtoon_frag:_c,points_vert:yc,points_frag:bc,shadow_vert:vc,shadow_frag:Mc,sprite_vert:Sc,sprite_frag:wc},B={common:{diffuse:{value:new Re(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new J},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new J}},envmap:{envMap:{value:null},envMapRotation:{value:new J},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new J}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new J}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new J},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new J},normalScale:{value:new Ve(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new J},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new J}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new J}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new J}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Re(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Re(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0},uvTransform:{value:new J}},sprite:{diffuse:{value:new Re(16777215)},opacity:{value:1},center:{value:new Ve(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new J},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0}}},Er={basic:{uniforms:De([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.fog]),vertexShader:ne.meshbasic_vert,fragmentShader:ne.meshbasic_frag},lambert:{uniforms:De([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new Re(0)},envMapIntensity:{value:1}}]),vertexShader:ne.meshlambert_vert,fragmentShader:ne.meshlambert_frag},phong:{uniforms:De([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new Re(0)},specular:{value:new Re(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ne.meshphong_vert,fragmentShader:ne.meshphong_frag},standard:{uniforms:De([B.common,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.roughnessmap,B.metalnessmap,B.fog,B.lights,{emissive:{value:new Re(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ne.meshphysical_vert,fragmentShader:ne.meshphysical_frag},toon:{uniforms:De([B.common,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.gradientmap,B.fog,B.lights,{emissive:{value:new Re(0)}}]),vertexShader:ne.meshtoon_vert,fragmentShader:ne.meshtoon_frag},matcap:{uniforms:De([B.common,B.bumpmap,B.normalmap,B.displacementmap,B.fog,{matcap:{value:null}}]),vertexShader:ne.meshmatcap_vert,fragmentShader:ne.meshmatcap_frag},points:{uniforms:De([B.points,B.fog]),vertexShader:ne.points_vert,fragmentShader:ne.points_frag},dashed:{uniforms:De([B.common,B.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ne.linedashed_vert,fragmentShader:ne.linedashed_frag},depth:{uniforms:De([B.common,B.displacementmap]),vertexShader:ne.depth_vert,fragmentShader:ne.depth_frag},normal:{uniforms:De([B.common,B.bumpmap,B.normalmap,B.displacementmap,{opacity:{value:1}}]),vertexShader:ne.meshnormal_vert,fragmentShader:ne.meshnormal_frag},sprite:{uniforms:De([B.sprite,B.fog]),vertexShader:ne.sprite_vert,fragmentShader:ne.sprite_frag},background:{uniforms:{uvTransform:{value:new J},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ne.background_vert,fragmentShader:ne.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new J}},vertexShader:ne.backgroundCube_vert,fragmentShader:ne.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ne.cube_vert,fragmentShader:ne.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ne.equirect_vert,fragmentShader:ne.equirect_frag},distance:{uniforms:De([B.common,B.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ne.distance_vert,fragmentShader:ne.distance_frag},shadow:{uniforms:De([B.lights,B.fog,{color:{value:new Re(0)},opacity:{value:1}}]),vertexShader:ne.shadow_vert,fragmentShader:ne.shadow_frag}};Er.physical={uniforms:De([Er.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new J},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new J},clearcoatNormalScale:{value:new Ve(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new J},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new J},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new J},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new J},sheen:{value:0},sheenColor:{value:new Re(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new J},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new J},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new J},transmissionSamplerSize:{value:new Ve},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new J},attenuationDistance:{value:0},attenuationColor:{value:new Re(0)},specularColor:{value:new Re(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new J},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new J},anisotropyVector:{value:new Ve},anisotropyMap:{value:null},anisotropyMapTransform:{value:new J}}]),vertexShader:ne.meshphysical_vert,fragmentShader:ne.meshphysical_frag};var Tc=new J;Tc.set(-1,0,0,0,1,0,0,0,1);var rg={[Zi]:"LINEAR_TONE_MAPPING",[Ji]:"REINHARD_TONE_MAPPING",[Ki]:"CINEON_TONE_MAPPING",[ji]:"ACES_FILMIC_TONE_MAPPING",[es]:"AGX_TONE_MAPPING",[ts]:"NEUTRAL_TONE_MAPPING",[Qi]:"CUSTOM_TONE_MAPPING"};var og=new Float32Array(16),ag=new Float32Array(9),lg=new Float32Array(4);var cg={[Zi]:"Linear",[Ji]:"Reinhard",[Ki]:"Cineon",[ji]:"ACESFilmic",[es]:"AgX",[ts]:"Neutral",[Qi]:"Custom"};var ug={[hr]:"SHADOWMAP_TYPE_PCF",[fr]:"SHADOWMAP_TYPE_VSM"};var hg={[gr]:"ENVMAP_MODE_REFRACTION"};var fg={[dr]:"ENVMAP_BLENDING_MULTIPLY",[pr]:"ENVMAP_BLENDING_MIX",[mr]:"ENVMAP_BLENDING_ADD"};var Ec=new J;Ec.set(-1,0,0,0,1,0,0,0,1);var dg=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var as={format:"portals-level",version:1,id:"cistern",label:"Cistern",style:"cistern",note:"The cistern hall, dumped from world.ts (cisternFromCode) by tools/levelDump.ts, then factored into kit pieces (walls with bays, pilasters, the pierced roof, the gallery, the arcades\u2026) by tools/levelKits.ts: each expands to exactly the boxes it was built from. Its props (the jars, the columns' drums, the fallen stones) are prop pieces, from the code's list by tools/levelProps.ts. The game builds it from this file (world.ts CISTERN_ROOM). Metres, y up, +z south, yaw 0 facing -z.",grid:{snap:.05,major:.5,coarse:1},room:{name:"cistern",inside:{min:[-11,0,-9.8],max:[22,10.5,9.8]},start:{feet:[0,.7,8.8],yaw:0},sun:{dir:[.22,1,.34],colour:"#ffcf96",intensity:10,soft:.55},fill:{sky:"#8aa4b4",ground:"#5a4a36",intensity:.74},bounce:{pos:[-.17,4.2,-2.1],colour:"#efd9c2",intensity:57},lamps:[{id:"lamp-collapse",pos:[2.1,3,1.66],colour:"#ffc890",intensity:12.8,on:"collapse",note:"A little warmth off the floor where the collapse's blade lands."},{id:"lamp-block",pos:[-2.9,2.4,-5.6],colour:"#ffc890",intensity:8,on:"light-hole",note:"Off the third hole's patch, on and round the fallen block (a pace east of it, so its face isn't a hot spot)."},{id:"lamp-gallery",pos:[6.13,6.6,-8.75],colour:"#ffd9ad",intensity:10.6,on:"gallery-hole",note:"The daylight off the gallery's floor by the door (no brazier now: user)."},{id:"lamp-altar",pos:[16.900000000000002,2.15,-.7],colour:"#ffcb8e",intensity:6,on:"side-chamber",note:"In the side chamber: the gold off the lit altar."},{id:"lamp-vault",pos:[16.700000000000003,4.3,-1.1],colour:"#f2cfa2",intensity:4,on:"side-chamber",note:"The shaft's light thrown back up the vault, warm, from below the first course (it was sky blue, and every course read as a blue band)."},{id:"lamp-pool",pos:[18.3,.15,-1.9],colour:"#86b6c2",intensity:2.5,on:"side-chamber",note:"Under the water's surface: it lights the walls round the pool, not the water."}],sconces:[],sky:{low:"#ffd6a2",high:"#88aedc",glow:2},shafts:{colour:"#ffd49a",strength:.95},air:{tint:"#5f6a5c",amount:.055},wind:.03,exposure:1.28,shadowReach:24,beds:[],trees:[],openings:[{id:"oculus",axis:1,at:10.5,u:[.79,3.19],v:[.03,2.43],note:"The sun comes down through it onto the floor: its light lands on the lure (the hole is the lure's spot moved up the sun to the roof)."},{id:"collapse",axis:1,at:10.5,u:[3.6,5],v:[3.68,6.28],note:"A narrow gap where the roof has fallen in."},{id:"shrine-hole",axis:1,at:10.5,u:[-9.44,-8.84],v:[5.28,5.88]},{id:"gallery-hole",axis:1,at:10.5,u:[6.77,9.57],v:[-7.08,-6.28]},{id:"light-hole",axis:1,at:10.5,u:[-2.88,-1.38],v:[-3.71,-2.41],note:"User: more light. Its shaft lands at the gallery's foot west of the middle, the darkest part of the room before."},{id:"side-oculus",axis:1,at:10.5,u:[18.091000000000005,20.091000000000005],v:[1.577,3.577],on:"side-chamber",note:"The side chamber's oculus, given where its beam crosses the roof's height (the pool's reflection looks for the sky there)."},{id:"exit",axis:2,at:-9.8,u:[5.53,8.13],v:[4.4,8],note:"The doorway out of the gallery. (The entry is no opening: its slab shuts it, and a shaft of sun through a shut door would show.)"}],puddles:[[.53,6.39,1.5],[-7.61,-4.9,1.3],[9.1,1.14,1.1],[-3.15,7.61,1],[8.31,7.88,1.4],[-9.28,-1.93,.9],[2.71,-6.12,.9],[2.36,1.57,1.3],[4.81,5.25,1.1],[3.41,3.15,.9],[-2.54,-3.41,.8],[-3.68,-6.74,.8],[-8.4,5.25,1],[9.28,-3.85,.9],[-3.85,8.22,.9],[4.9,-5.77,1]]},spots:{walk:.7,water:.45,pool:{x:[14.400000000000002,19.8],z:[-3.2,2.2]},channel:{x:[0,0],z:[0,0]},side:{centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,crown:7.6,oculus:[17.453000000000003,19.453000000000003,.5909999999999997,2.5909999999999997],oculusCentre:[18.453000000000003,1.5909999999999997],oculusRadius:1,lean:[1.353,2.0909999999999997],pool:{x:[14.400000000000002,19.8],z:[-3.2,2.2]},island:[16,18.200000000000003,-1.6,.6000000000000001],altar:[17.1,1.45,-.5],arch:{x:[11,12.200000000000001],z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:{x:[21.1,21.45],z:[-1.05,.050000000000000044],height:2.6}},hall:{x:11,z:9.8},roof:10.5,oculus:[.79,3.19,.03,2.43],collapse:[3.6,5,3.68,6.28],lightHole:[-2.88,-1.38,-3.71,-2.41],block:{x:[-6.29,-4.39],z:[-6.74,-5.34],top:3.2},lure:[-.17,.7,-2.1],altar:[.03,.7,-2.1],gallery:{top:4.4,front:-7,deck:3.9,piers:[-9.19,-6.56,-3.94,-1.31,1.31,3.94,6.56,9.19]},door:{x:[5.53,8.13],y:[4.4,8]},galleryHole:[6.77,9.57,-7.08,-6.28],exit:{pos:[6.83,4.4,-9.8],normal:[0,0,-1],width:2.6,height:3.6},entry:{pos:[0,.7,9.8],normal:[0,0,1],width:2.6,height:3.6},entrySkirt:2.48,ledge:4.8,ledgeFrom:2.67,shrine:{top:5.9,x:[-11,-9.54],z:[1.75,6.39]},shrineHole:[-9.44,-8.84,5.28,5.88],piers:[-4.55,-1.22,3.15,7.53],parapet:5.5},views:[{id:"c-start",label:"Coming in",note:"Eye height where you come in: the floor in its shaft of sun, the gallery on its piers, the doorway out up on the right.",position:[0,2.3200000000000003,8.92],target:[0,2.6,-2.62],fov:70},{id:"c-whole",label:"Whole cistern",note:"The room as a whole: two arcades of piers, the side chamber's arch, the gallery along the north wall.",position:[-5.25,8.4,9.1],target:[.7,1.2,-2.62],fov:62},{id:"c-altar",label:"In the light",note:"Where the oculus's light falls on the floor: where the power lies.",position:[3.15,2.2,2.8],target:[-.18,1.4,-2.1],fov:55},{id:"c-shaft",label:"Up the shafts",note:"The oculus and the collapse, ivy and roots hanging into the light, a fig's leaves over the gap.",position:[-1.93,1.4,2.1],target:[1.93,10,1.22],fov:65},{id:"c-gallery",label:"From the gallery",note:"Only a portal gets you up here: the whole room below, the doorway's daylight along the floor.",position:[-3.15,6.5,-7.52],target:[.7,1,1.75],fov:70},{id:"c-door",label:"The doorway out",note:"From the gallery, the way on: daylight and trees beyond.",position:[3.32,6.0200000000000005,-7.88],target:[6.83,5.8,-14],fov:65},{id:"c-water",label:"Under the gallery",note:"The gallery on its row of piers, open floor under it, the north wall's foot.",position:[-1.75,2,-2.98],target:[.18,2,-9.28],fov:65},{id:"c-decay",label:"Stone and moss",note:"A pier of pale limestone, ivy up it, moss and grime at its foot, ferns along the walk.",position:[6.04,1.9,6.83],target:[7.61,1.6,3.15],fov:60},{id:"c-on-ledge",label:"On the east ledge",note:"Reached only by a fling: drop from the gallery's parapet into a portal on the walk, rise out of its twin under the rope.",position:[9.62,6.42,9.1],target:[-2.45,2.2,-2.45],fov:70},{id:"c-shrine",label:"In the shrine",note:"The highest place, only by portal: an offering jar on its plinth in a shaft of light from a hole in the roof.",position:[-9.97,7.5200000000000005,2.27],target:[-10.33,6.4,5.25],fov:70},{id:"c-ledge",label:"Rope on the ledge",note:"The east aisle's roof, a ledge out of reach: a rope tied off up there, hanging frayed and short.",position:[1.93,2.6,2.98],target:[7.61,4,6.65],fov:60},{id:"c-collapse",label:"Under the collapse",note:"A blade of light through the fallen roof, roots hanging down it, onto the floor.",position:[-.7,1.5,5.42],target:[4.2,6.4,4.73],fov:65}],links:[{id:"door-loop",kind:"seamless-pair",top:"exit",bottom:"entry",slab:"entry-slab",note:"The way out (the exit, on the gallery) leads in through the entry; the slab shuts the entry behind you. The game reads it here (ours/levelStory.ts); wait and close (s) set the slab's timing, 3 and 3.8 when left out."}],triggers:[{id:"t-weird",label:"Huh. That's weird.",after:"door-loop:closed",within:20,look:{toward:"entry",dot:.6},once:"loop",do:[{say:"weird",delay:.45,gain:.6,wet:.08,duckFor:3}],note:"Once the slab is shut behind you (within 20 s), turn round to where the doorway was: under his breath. Once each time round the loop."}],pieces:[{id:"floor",group:"shell",kit:"box",kind:"floor",min:[-11,-.6,-9.8],max:[11,.7,9.8],note:"Level throughout, cut deep, so a portal in it has depth to fall into."},{id:"roof",group:"shell",kit:"slab",kind:"wall",min:[-11.6,10.5,-10.4],max:[11.6,11.1,10.4],params:{holes:["oculus","collapse","shrine-hole","gallery-hole","light-hole"]}},{id:"wall-w",group:"walls",kit:"wall",kind:"wall",min:[-11.6,0,-10.4],max:[-11,10.5,10.4],floorAt:.7,params:{bays:"pilasters-w",band:.5},note:"The west wall, the whole height, cut into bays round its pilasters."},{id:"wall-e-n",group:"walls",kit:"wall",kind:"wall",min:[11,0,-10.4],max:[11.6,10.5,-1.5],floorAt:.7,params:{bays:"pilasters-e",band:.5},note:"The east wall north of the side chamber's arch."},{id:"wall-e-s",group:"walls",kit:"wall",kind:"wall",min:[11,0,.5],max:[11.6,10.5,10.4],floorAt:.7,params:{bays:"pilasters-e",band:.5},note:"The east wall south of the side chamber's arch."},{id:"wall-e-under",group:"walls",kit:"wall",kind:"wall",min:[11,0,-1.5],max:[11.6,.09999999999999998,.5],note:"Under the side chamber's arch floor (the special piece draws the rest round the arch)."},{id:"wall-s-foot-w",group:"walls",kit:"wall",kind:"wall",min:[-11,0,9.8],max:[-1.3,.7,10.4]},{id:"threshold-entry",group:"walls",kit:"wall",kind:"accent",min:[-1.3,0,9.8],max:[1.3,.7,10.4],note:"Threshold, user, image 9: 'incredibly sudden'. Under each doorway the course is the gallery deck's stone, so the floor runs on through the door as one."},{id:"wall-s-foot-e",group:"walls",kit:"wall",kind:"wall",min:[1.3,0,9.8],max:[11,.7,10.4]},{id:"wall-s-w",group:"walls",kit:"wall",kind:"wall",min:[-11,.7,9.8],max:[-1.3,10.5,10.4],floorAt:.7,params:{bays:"pilasters-s",band:.5}},{id:"wall-s-e",group:"walls",kit:"wall",kind:"wall",min:[1.3,.7,9.8],max:[11,10.5,10.4],floorAt:.7,params:{bays:"pilasters-s",band:.5}},{id:"wall-s-over-entry",group:"walls",kit:"wall",kind:"wall",min:[-1.3,4.3,9.8],max:[1.3,10.5,10.4],params:{bays:"pilasters-s",band:.5},note:"Over the entry's doorway."},{id:"wall-n-foot",group:"walls",kit:"wall",kind:"wall",min:[-11,0,-10.4],max:[11,3.9,-9.8],floorAt:.7,note:"The north wall's foot in two, at the gallery's deck: a portal under the gallery stays under it."},{id:"wall-n-deck-w",group:"walls",kit:"wall",kind:"wall",min:[-11,3.9,-10.4],max:[5.53,4.4,-9.8]},{id:"threshold-exit",group:"walls",kit:"wall",kind:"accent",min:[5.53,3.9,-10.4],max:[8.13,4.4,-9.8],note:"The exit's threshold: the gallery deck's stone, so the floor runs on through the door."},{id:"wall-n-deck-e",group:"walls",kit:"wall",kind:"wall",min:[8.13,3.9,-10.4],max:[11,4.4,-9.8]},{id:"wall-n-top",group:"walls",kit:"wall",kind:"wall",min:[-11,8,-10.4],max:[11,10.5,-9.8],params:{bays:"pilasters-n",band:.5},note:"The north wall over the exit's doorway, to the roof."},{id:"wall-n-w",group:"walls",kit:"wall",kind:"wall",min:[-11,4.4,-10.4],max:[5.53,8,-9.8],floorAt:4.4,params:{bays:"pilasters-n"}},{id:"wall-n-e",group:"walls",kit:"wall",kind:"wall",min:[8.13,4.4,-10.4],max:[11,8,-9.8],floorAt:4.4,params:{bays:"pilasters-n"}},{id:"pilasters-w",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:2,face:-11,inward:1,at:[-4.55,-1.22,7.53],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-e",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:2,face:11,inward:-1,at:[-4.55,3.15,7.53],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-s",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:0,face:9.8,inward:-1,at:[-6.56,-2.1,2.1,6.56],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-n",group:"walls",kit:"pilasters",params:{axis:0,face:-9.8,inward:1,at:[-8.92,-3.85,1.05],y0:4.4,top:10,half:.45,depth:.3}},{id:"cornice",group:"walls",kit:"cornice",kind:"trim",min:[-11,10,-9.8],max:[11,10.26,9.8],params:{depth:.24}},{id:"exit-stair",group:"doorways",kit:"stair",params:{pos:[6.83,4.4,-9.8],normal:[0,0,-1],width:2.6,height:3.6,wall:.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16},note:"Outside a doorway: the sill-stone, a stair of twelve steps up 2.4 m to the ground beyond, cheek walls either side. None of it takes a portal."},{id:"entry-stair",group:"doorways",kit:"stair",params:{pos:[0,.7,9.8],normal:[0,0,1],width:2.6,height:3.6,wall:.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16}},{id:"side-chamber",group:"side-chamber",kit:"special:side-chamber",params:{centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,altarTop:1.45,hole:1,walk:.7,roof:10.5,arch:{from:11,z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:2.6},note:"User, round 3: a room to the side with the water and the altar, the light on the altar through the ceiling. An octagon off the east wall through a stepped corbel arch; drawn by sideChamber.ts, its solid parts by world.ts sideChamber(). None takes a portal."},{id:"entry-slab",group:"doorways",kit:"box",kind:"hidden",min:[-1.3,.7,9.81],max:[1.3,4.3,10.360000000000001],tag:"entryDoor",note:"The slab that shuts the entry: drawn and moved by cistern.ts (setEntryDoor), slid sideways into the wall to open; the game makes it solid or passable by its tag. Its face a hair behind the wall's, so shut it reads as wall. Takes a portal while shut (playtest 2)."},{id:"gallery",group:"gallery",kit:"gallery",params:{x:[-11,11],wall:-9.8,front:-7,deck:3.9,top:4.4,walk:.7,piers:[-9.19,-6.56,-3.94,-1.31,1.31,3.94,6.56,9.19],beams:[-9.19,-6.56,-3.94,-1.31,1.31,3.94],roof:10.5,parapet:5.5},note:"No lip along the deck's edge: from the fallen block it would be a foothold up to the parapet."},{id:"block",group:"floor",kit:"box",kind:"accent",min:[-6.29,.7,-6.74],max:[-4.39,3.2,-5.34],floorAt:.7,note:"User: something that almost lets you jump up. Its top 2.5 m over the floor, just past a jump and a step up (1.61 + 0.36 m); from its top the parapet is out of reach too. Portals take its faces."},{id:"arcade-w",group:"arcades",kit:"arcade",params:{x:[-8.01,-7.22],piers:[-4.55,-1.22,3.15,7.53],walk:.7,top:10.5}},{id:"arcade-e",group:"arcades",kit:"arcade",params:{x:[7.22,8.01],piers:[-4.55,-1.22,3.15,7.53],walk:.7,top:10.5,low:{from:2.67,top:3.85,cap:4.1}}},{id:"ledge-lintel",group:"arcades",kit:"box",kind:"accent",min:[7.13,4.1,2.67],max:[8.09,4.8,9.8]},{id:"ledge-roof",group:"arcades",kit:"box",kind:"block",min:[8.09,4.4,2.67],max:[11,4.8,9.8],note:"The east aisle's roof behind the lintel: takes a portal (the one block-kind box that does)."},{id:"shrine",group:"shrine",kit:"balcony",params:{x:[-11,-9.54],z:[1.75,6.39],top:5.9,corbels:[2.28,4.07,5.86],plinth:4.07}},{id:"nave-beams",group:"arcades",kit:"beams",kind:"accent",params:{axis:2,across:[-7.91,11],y:[9.9,10.5],at:[-1.22,3.15,7.53],half:.26},note:"Beams across the nave, their ends 10 cm into the piers, not flush with their faces (z-fighting)."},{id:"skirt-w",group:"walls",kit:"box",kind:"trim",min:[-11,.7,-9.8],max:[-10.92,.86,9.8],refuse:!0},{id:"skirt-e-1",group:"walls",kit:"box",kind:"trim",min:[10.92,.7,-9.8],max:[11,.86,-1.66],refuse:!0},{id:"skirt-e-2",group:"walls",kit:"box",kind:"trim",min:[10.92,.7,.66],max:[11,.86,9.8],refuse:!0},{id:"skirt-n",group:"walls",kit:"box",kind:"trim",min:[-11,.7,-9.8],max:[11,.86,-9.72],refuse:!0},{id:"skirt-s-1",group:"walls",kit:"box",kind:"trim",min:[-11,.7,9.66],max:[-2.48,.86,9.74],refuse:!0,note:`By the entry, from inside the pilasters' bases either side of it (user, "end door").`},{id:"skirt-s-2",group:"walls",kit:"box",kind:"trim",min:[2.48,.7,9.66],max:[11,.86,9.74],refuse:!0},{id:"jar-1",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.62,at:[10.24,.7,-5.77],yaw:.3,aged:{seed:1}},note:"Old jars in the aisles and on the gallery, one fallen and broken on its side, some with their rims broken away."},{id:"jar-2",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.47,at:[9.54,.7,-6.21],yaw:2.1,aged:{seed:2,broken:.7}}},{id:"jar-3",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.58,at:[-10.33,.7,7.7],yaw:1.2,aged:{seed:3,broken:.35}}},{id:"jar-4",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.55,at:[-9.45,.85,6.65],yaw:.6,tip:[0,1.4507963267948965],aged:{seed:4,broken:1}}},{id:"jar-gallery",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.66,at:[10.15,4.4,-9.19],yaw:2.6,aged:{seed:5},on:"gallery"}},{id:"column-standing",group:"props",kit:"prop",params:{file:"columns",part:0,height:2.1,at:[-4.81,.7,6.83],yaw:.5},note:"A broken column standing at the walk's south-west corner, and drums of others fallen in the water and the aisle."},{id:"column-drum-1",group:"props",kit:"prop",params:{file:"columns",part:2,height:.62,at:[4.11,.7,.44],yaw:.2,tip:[1.5707963267948966,0],sink:.04,wet:.2}},{id:"column-drum-2",group:"props",kit:"prop",params:{file:"columns",part:3,height:.55,at:[9.1,.7,-2.62],yaw:1.4,tip:[1.5707963267948966,0],sink:.02}},{id:"column-west",group:"props",kit:"prop",params:{file:"columns",part:1,height:1.1,at:[-9.28,.7,-4.81],yaw:-.4}},{id:"jar-shrine",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.62,at:[-10.45,6.45,4.07],yaw:.7,aged:{seed:6},on:"shrine"},note:"On the shrine's plinth, in the light from the hole over it: an offering jar."},{id:"jar-ledge-1",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.5,at:[10.15,4.8,3.76],yaw:.9,aged:{seed:7,broken:.5},on:"ledge-roof"},note:"On the east ledge: the climber's jars."},{id:"jar-ledge-2",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.4,at:[10.33,4.8,8.4],yaw:2.2,tip:[0,1.4707963267948965],aged:{seed:8,broken:.8},on:"ledge-roof"}},{id:"stone-1",group:"props",kit:"prop",params:{file:"fallen_stone",across:1.05,at:[3.24,.7,2.71],yaw:.4,sink:.05,wet:.15},note:`(Coordinator, round 4: the big floor wants things that tell its scale and its story.) Stones fallen from the roof where it gave way (round the collapse's patch of light, east of the way to the lure), and from round the third hole by the block. ("Rock Scan - 13" by Loic Norgeot, Sketchfab, CC BY 4.0, scaled up to roof stones.)`},{id:"stone-2",group:"props",kit:"prop",params:{file:"fallen_stone",across:.55,at:[1.49,.7,3.15],yaw:2.2,sink:.03}},{id:"stone-3",group:"props",kit:"prop",params:{file:"fallen_stone",across:.42,at:[2.98,.7,.88],yaw:1.1,sink:.02}},{id:"stone-4",group:"props",kit:"prop",params:{file:"fallen_stone",across:.3,at:[3.85,.7,1.93],yaw:2.9,sink:.02}},{id:"stone-5",group:"props",kit:"prop",params:{file:"fallen_stone",across:.85,at:[-3.24,.7,-5.25],yaw:.9,sink:.04,wet:.1}},{id:"stone-6",group:"props",kit:"prop",params:{file:"fallen_stone",across:.38,at:[-3.76,.7,-4.29],yaw:2.4,sink:.02}},{id:"stone-7",group:"props",kit:"prop",params:{file:"fallen_stone",across:.6,at:[-6.48,.7,1.4],yaw:1.7,sink:.03}},{id:"stone-8",group:"props",kit:"prop",params:{file:"fallen_stone",across:.5,at:[5.42,.7,-4.73],yaw:.2,sink:.03}},{id:"column-drum-3",group:"props",kit:"prop",params:{file:"columns",part:2,height:.6,at:[-4.02,.7,2.98],yaw:1.2,tip:[1.5707963267948966,0],sink:.03},note:"Another drum of a column out in the west nave."},{id:"jar-toppled",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.52,at:[6.04,.86,-1.93],yaw:.5,tip:[0,1.4907963267948965],aged:{seed:9,broken:.6}},note:"A jar toppled by the east arcade."}]};var le=(r,e,t,n,i,s,o="block")=>({min:new L(Math.min(r,n),Math.min(e,i),Math.min(t,s)),max:new L(Math.max(r,n),Math.max(e,i),Math.max(t,s)),kind:o});function ls(r,e,t,n,i,s,o,a){let l=[],c=[...new Set([r,e,...o.flatMap(h=>[h[0],h[1]])])].filter(h=>h>=r&&h<=e).sort((h,f)=>h-f);for(let h=0;h<c.length-1;h++){let[f,p]=[c[h],c[h+1]],g=o.filter(y=>y[0]<p-1e-6&&y[1]>f+1e-6).sort((y,S)=>y[2]-S[2]),x=t;for(let y of g)y[2]>x&&l.push(le(f,i,x,p,s,y[2],a)),x=Math.max(x,y[3]);x<n&&l.push(le(f,i,x,p,s,n,a))}return l}var ie=(r,e,t)=>typeof r[e]=="number"?r[e]:t,Pt=(r,e)=>Array.isArray(r[e])?r[e].filter(t=>typeof t=="number"):[],ut=(r,e,t)=>Array.isArray(r[e])&&r[e].length===2?r[e]:t,Ar=(r,e,t)=>Array.isArray(r[e])&&r[e].length===3?r[e]:t,Rc=(r,e)=>r.level.pieces.find(t=>t.id===e),Cc=r=>r.kind==="block"||r.kind==="trim"||r.kind==="hidden"||r.kind==="floor"&&r.max.y<=.01;function Pc(r,e){let t=r.params??{},n=t.bays;if(typeof n=="string"){let s=Rc(e,n)?.params??{};return{at:Pt(s,"at"),half:ie(t,"half",ie(s,"half",.45))}}return{at:Array.isArray(n)?n:[],half:ie(t,"half",.45)}}var Ic={label:"Wall",about:"A wall with bays: cut at its pilasters' edges (its bays from a row of pilasters, or numbers), its top band under the cornice its own box.",expand(r,e){let t=r.kind??"wall",[n,i,s]=r.min,[o,a,l]=r.max,c=le(n,i,s,o,a,l,t),h=r.params??{},{at:f,half:p}=Pc(r,e),g=c.max.x-c.min.x>c.max.z-c.min.z?0:2,x=[c];if(f.length){let E=c.min.getComponent(g),N=c.max.getComponent(g),V=f.flatMap(M=>[M-p,M+p]).filter(M=>M>E+.01&&M<N-.01).sort((M,U)=>M-U),P=[E,...V,N];x=P.slice(1).map((M,U)=>{let F=le(c.min.x,c.min.y,c.min.z,c.max.x,c.max.y,c.max.z,c.kind);return F.min.setComponent(g,P[U]),F.max.setComponent(g,M),F})}let y=typeof h.band=="number"?h.band:0,S=[];for(let E of x){if(r.floorAt!==void 0&&(E.floorAt=r.floorAt),S.push(E),!y)continue;let N=a-y;if(E.min.y>N-1||E.max.y-E.min.y<1)continue;let V=le(E.min.x,N,E.min.z,E.max.x,E.max.y,E.max.z,t);E.max.y=N,S.push(V)}return S},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"kind",label:"kind",type:"kind"},{at:"bays",label:"bays",type:"ref",refKit:"pilasters",axis:r=>typeof r.params?.bays=="string"?void 0:r.max[0]-r.min[0]>r.max[2]-r.min[2]?0:2,hint:"the row of pilasters it is cut round (or none)"},{at:"band",label:"band",type:"num",hint:"the band under the cornice, its own box (m, 0 none)"},{at:"floorAt",label:"floorAt",type:"num",axis:1,hint:"the floor a portal low on it sits on"}],make:r=>({kind:"wall",min:[r[0]-2,r[1],r[2]-.3],max:[r[0]+2,r[1]+4,r[2]+.3],floorAt:r[1],params:{band:0}}),palette:!0},Lc={label:"Pilasters",about:"A row of pilasters up a wall's face, each a shaft, a base and a capital; the walls that name it are cut into bays round them.",expand(r){let e=r.params??{},t=ie(e,"axis",0)===2?2:0,n=ie(e,"face",0),i=ie(e,"inward",1),s=ie(e,"y0",0),o=ie(e,"top",4),a=ie(e,"half",.45),l=ie(e,"depth",.3),c=e.base??{},h=e.cap??{},f=[];for(let p of Pt(e,"at")){let g=n+i*l,x=t===0?le(p-a,s,n,p+a,o,g,"accent"):le(n,s,p-a,g,o,p+a,"accent"),y=(N,V,P,M)=>t===0?le(p-a-P,N,n,p+a+P,V,n+i*(l+M),"accent"):le(n,N,p-a-P,n+i*(l+M),V,p+a+P,"accent");r.floorAt!==void 0&&(x.floorAt=r.floorAt);let S=c.grow??.09,E=h.grow??.07;f.push(x,y(s,s+(c.h??.42),S,S),y(o-(h.h??.36),o,E,E))}return f},fields:[{at:"at",label:"middles",type:"nums",axis:r=>ie(r.params??{},"axis",0)===2?2:0,hint:"each pilaster's middle along the wall"},{at:"axis",label:"runs along",type:"axis"},{at:"face",label:"wall face",type:"num",axis:r=>ie(r.params??{},"axis",0)===2?0:2},{at:"inward",label:"into room",type:"num",hint:"+1 or -1"},{at:"y0",label:"stands at",type:"num",axis:1},{at:"top",label:"top",type:"num",axis:1},{at:"half",label:"half width",type:"num"},{at:"depth",label:"stands out",type:"num"},{at:"floorAt",label:"floorAt",type:"num",axis:1}],make:r=>({floorAt:r[1],params:{axis:0,face:r[2],inward:1,at:[r[0]-1.5,r[0],r[0]+1.5],y0:r[1],top:r[1]+4,half:.45,depth:.3}}),palette:!0},Nc=(r,e)=>(Array.isArray(r.params?.holes)?r.params.holes:[]).flatMap(t=>{if(typeof t=="string"){let n=e.level.room.openings.find(i=>i.id===t);return n&&n.axis===1?[[n.u[0],n.u[1],n.v[0],n.v[1]]]:[]}return Array.isArray(t)&&t.length===4?[t]:[]}),Dc={label:"Slab with holes",about:"A slab (a roof, a floor) cut round its holes: the room's openings by name, so the sun comes down through each.",expand(r,e){let[t,n,i]=r.min,[s,o,a]=r.max;return ls(t,s,i,a,n,o,Nc(r,e),r.kind??"wall")},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"kind",label:"kind",type:"kind"},{at:"holes",label:"holes",type:"holes",hint:"the openings (to the sky) it is cut round"}],make:r=>({kind:"wall",min:[r[0]-2,r[1]+3,r[2]-2],max:[r[0]+2,r[1]+3.6,r[2]+2],params:{holes:[]}}),palette:!0},Uc={label:"Cornice",about:"A moulding round the four walls of a room, under its roof.",expand(r){let[e,t,n]=r.min,[i,s,o]=r.max,a=ie(r.params??{},"depth",.24),l=r.kind??"trim";return[le(e,t,n,e+a,s,o,l),le(i-a,t,n,i,s,o,l),le(e,t,o-a,i,s,o,l),le(e,t,n,i,s,n+a,l)]},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"depth",label:"stands out",type:"num"}],make:r=>({kind:"trim",min:[r[0]-3,r[1]+3,r[2]-3],max:[r[0]+3,r[1]+3.26,r[2]+3],params:{depth:.24}}),palette:!1},Fc={label:"Stair out",about:"Outside a doorway: its sill, a stair up to the ground beyond, cheek walls either side. Takes no portal.",expand(r){let e=r.params??{},t=Ar(e,"pos",[0,0,0]),n=Ar(e,"normal",[0,0,1]),i=ie(e,"width",2.6),s=ie(e,"height",3.6),o=ie(e,"wall",.6),a=ie(e,"sill",1.3),l=ie(e,"run",4.1),c=ie(e,"rise",2.4),h=ie(e,"steps",12),f=ie(e,"ground",16),p=[],[g,x,y]=t,S=n[2],E=g-i/2,N=g+i/2,V=x+s,P=(U,F)=>[y+S*U,y+S*F],M=(U,F,q,j,oe,ae,ce)=>{let[de,be]=P(q,ae),D=le(U,F,de,j,oe,be,ce);D.refuse=!0,p.push(D)};M(E-.2,x-.5,o,N+.2,x,o+a,"accent");for(let U=0;U<h;U++)M(E-.2,x-.5,o+a+l*U/h,N+.2,x+c*(U+1)/h,o+a+l*(U+1)/h,"accent");M(E-3,x+c-.6,o+a+l,N+3,x+c,o+a+l+f,"accent");for(let[U,F]of[[E-.8,E-.2],[N+.2,N+.8]])M(U,x-.5,o,F,V+1.2,o+a+l*.5,"wall"),M(U,x-.5,o+a+l*.5,F,x+c+1.4,o+a+l+.4,"wall");return p},fields:[{at:"pos",label:"doorway",type:"v3",axis:"xyz",hint:"the middle of its floor line, on the wall's inner face"},{at:"normal",label:"out",type:"v3",hint:"out of the room: [0, 0, 1] south, [0, 0, -1] north"},{at:"width",label:"width",type:"num"},{at:"height",label:"height",type:"num"},{at:"steps",label:"steps",type:"num"},{at:"rise",label:"rise",type:"num"},{at:"run",label:"run",type:"num"}],make:r=>({params:{pos:[r[0],r[1],r[2]],normal:[0,0,1],width:2.6,height:3.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16}}),palette:!0},Oc={label:"Gallery",about:"A deck along a wall on a row of piers, lintels under it, beams over it, a parapet along its edge.",expand(r){let e=r.params??{},[t,n]=ut(e,"x",[-5,5]),i=ie(e,"wall",-5),s=ie(e,"front",-3),o=ie(e,"deck",3.9),a=ie(e,"top",4.4),l=ie(e,"walk",0),c=ie(e,"roof",8),h=ie(e,"parapet",5.5),f=[le(t,o,i,n,a,s,"accent"),le(t,o-.4,s-.55,n,o,s,"accent")],p=Pt(e,"piers");for(let g of p){let x=le(g-.3,l,s-.6,g+.3,o-.4,s-.05,"accent");x.floorAt=r.floorAt??l,f.push(x,le(g-.4,l,s-.7,g+.4,l+.3,s+.05,"accent"))}for(let g of p)f.push(le(g-.22,o-.36,i,g+.22,o,s-.55,"accent"));for(let g of Pt(e,"beams"))f.push(le(g-.24,c-.55,i,g+.24,c,s,"accent"));return f.push(le(t,a,s-.35,n,h,s,"accent")),f},fields:[{at:"x",label:"from, to (x)",type:"pair",axis:0},{at:"wall",label:"wall (z)",type:"num",axis:2},{at:"front",label:"front (z)",type:"num",axis:2},{at:"piers",label:"piers (x)",type:"nums",axis:0},{at:"beams",label:"beams (x)",type:"nums",axis:0},{at:"walk",label:"floor",type:"num",axis:1},{at:"deck",label:"deck under",type:"num",axis:1},{at:"top",label:"deck top",type:"num",axis:1},{at:"parapet",label:"parapet top",type:"num",axis:1},{at:"roof",label:"roof",type:"num",axis:1}],make:r=>({params:{x:[r[0]-4,r[0]+4],wall:r[2]-2.8,front:r[2],deck:r[1]+3.2,top:r[1]+3.7,walk:r[1],piers:[r[0]-3,r[0],r[0]+3],beams:[],roof:r[1]+7,parapet:r[1]+4.8}}),palette:!0},Bc={label:"Arcade",about:"A row of heavy piers on bases (to the roof, or some under a lintel's cap).",expand(r){let e=r.params??{},[t,n]=ut(e,"x",[-.4,.4]),i=ie(e,"walk",0),s=ie(e,"top",4),o=e.low,a=[];for(let l of Pt(e,"piers")){let c=!o||l<o.from,h=le(t,i,l-.45,n,c?s:o.top,l+.45,"accent");h.floorAt=r.floorAt??i,a.push(h),a.push(le(t-.1,i,l-.55,n+.1,i+.38,l+.55,"accent")),c||a.push(le(t-.1,o.top,l-.55,n+.1,o.cap,l+.55,"accent"))}return a},fields:[{at:"x",label:"across (x)",type:"pair",axis:0},{at:"piers",label:"piers (z)",type:"nums",axis:2},{at:"walk",label:"floor",type:"num",axis:1},{at:"top",label:"top",type:"num",axis:1},{at:"low.from",label:"low from (z)",type:"num",axis:2,hint:"piers from here on stop under a cap"},{at:"low.top",label:"low top",type:"num",axis:1},{at:"low.cap",label:"cap top",type:"num",axis:1}],make:r=>({params:{x:[r[0]-.4,r[0]+.4],piers:[r[2]-2,r[2]+2],walk:r[1],top:r[1]+4}}),palette:!0},kc={label:"Balcony",about:"A balcony on corbels high on a wall, a low parapet round it, a plinth on it (corbels and plinth take no portal).",expand(r){let e=r.params??{},[t,n]=ut(e,"x",[0,1.5]),[i,s]=ut(e,"z",[0,4]),o=ie(e,"top",4),a=[le(t,o-.4,i,n,o,s,"accent")];for(let l of Pt(e,"corbels"))a.push(le(t,o-1,l-.2,t+.7,o-.4,l+.2,"block"));return a.push(le(n-.2,o,i,n,o+.5,s,"accent"),le(t,o,i,n-.2,o+.5,i+.2,"accent"),le(t,o,s-.2,n-.2,o+.5,s,"accent")),typeof e.plinth=="number"&&a.push(le(t+.25,o,e.plinth-.3,t+.85,o+.55,e.plinth+.3,"block")),a},fields:[{at:"x",label:"x (wall, edge)",type:"pair",axis:0},{at:"z",label:"z",type:"pair",axis:2},{at:"top",label:"top",type:"num",axis:1},{at:"corbels",label:"corbels (z)",type:"nums",axis:2},{at:"plinth",label:"plinth (z)",type:"num",axis:2}],make:r=>({params:{x:[r[0]-.75,r[0]+.75],z:[r[2]-2,r[2]+2],top:r[1]+4,corbels:[r[2]-1.5,r[2],r[2]+1.5]}}),palette:!0},zc={label:"Beam row",about:"Beams side by side under a ceiling, each a set width.",expand(r){let e=r.params??{},t=ie(e,"axis",2),[n,i]=ut(e,"across",[-2,2]),[s,o]=ut(e,"y",[3.4,4]),a=ie(e,"half",.26);return Pt(e,"at").map(l=>t===2?le(n,s,l-a,i,o,l+a,r.kind??"accent"):le(l-a,s,n,l+a,o,i,r.kind??"accent"))},fields:[{at:"at",label:"middles",type:"nums",axis:r=>ie(r.params??{},"axis",2)===2?2:0},{at:"axis",label:"row runs along",type:"axis"},{at:"across",label:"span",type:"pair",axis:r=>ie(r.params??{},"axis",2)===2?0:2},{at:"y",label:"bottom, top",type:"pair",axis:1},{at:"half",label:"half width",type:"num"}],make:r=>({kind:"accent",params:{axis:2,across:[r[0]-3,r[0]+3],y:[r[1]+3.4,r[1]+4],at:[r[2]-1.5,r[2],r[2]+1.5],half:.26}}),palette:!0},Vc={label:"Pier",about:"One pier on a base, standing on the floor.",expand(r){let e=r.params??{},[t,n]=ut(e,"at",[0,0]),[i,s]=ut(e,"size",[.8,.8]),[o,a]=ut(e,"y",[0,4]),l=le(t-i/2,o,n-s/2,t+i/2,a,n+s/2,r.kind??"accent");a-o>2&&(l.floorAt=r.floorAt??o);let c=[l],h=ie(e,"base",.1);return h>0&&c.push(le(t-i/2-h,o,n-s/2-h,t+i/2+h,o+.38,n+s/2+h,r.kind??"accent")),c},fields:[{at:"at",label:"middle (x, z)",type:"pair",axis:"xz"},{at:"size",label:"size (x, z)",type:"pair"},{at:"y",label:"bottom, top",type:"pair",axis:1},{at:"base",label:"base grows",type:"num"},{at:"kind",label:"kind",type:"kind"}],make:r=>({kind:"accent",params:{at:[r[0],r[2]],size:[.8,.8],y:[r[1],r[1]+4],base:.1}}),palette:!0},Hc={label:"Prop",about:"A scanned thing in the room (a jar, a drum, a fallen stone): dressing only, no collision.",expand:()=>[],fields:[{at:"at",label:"stands at",type:"v3",axis:"xyz"},{at:"file",label:"model",type:"text"},{at:"height",label:"height",type:"num"},{at:"across",label:"across",type:"num"},{at:"yaw",label:"turned",type:"num"},{at:"sink",label:"sunk",type:"num"},{at:"wet",label:"wet",type:"num"}],make:r=>({params:{file:"antique_ceramic_vase_01",height:.6,at:[r[0],r[1],r[2]],yaw:0,aged:{seed:11}}}),palette:!0},Rr={wall:Ic,pilasters:Lc,slab:Dc,cornice:Uc,stair:Fc,gallery:Oc,arcade:Bc,balcony:kc,beams:zc,pier:Vc,prop:Hc},cs=r=>Object.prototype.hasOwnProperty.call(Rr,r),Cr=r=>cs(r.kit);function Pr(r,e){let n=Rr[r.kit].expand(r,e);for(let i of n)r.kit!=="stair"&&Cc(i)&&(i.refuse=!0),r.refuse===!0?i.refuse=!0:r.refuse===!1&&delete i.refuse,r.seeThrough&&(i.seeThrough=!0);return n}var Gc="portals-level",Ir={cistern:{label:"Cistern",about:"Dark weathered ashlar, a wet flagged floor with standing water, sun through holes in the roof, dust in the shafts, drips and a long dark echo."}},Lr=1,Wc=r=>r.kit==="box",cn=r=>new L(r[0],r[1],r[2]);function Xc(r){let e={min:cn(r.min),max:cn(r.max),kind:r.kind};return r.refuse&&(e.refuse=!0),r.faces&&Object.keys(r.faces).length&&(e.faces={...r.faces}),r.seeThrough&&(e.seeThrough=!0),r.floorAt!==void 0&&(e.floorAt=r.floorAt),r.tag!==void 0&&(e.tag=r.tag),e}function un(r,e){let t=[],n=[];for(let i of r.pieces){if(Wc(i))t.push(Xc(i));else if(Cr(i)){let s=Pr(i,{level:r}),o=i.faces;if(o&&Object.keys(o).length)for(let a of s)a.faces={...o};t.push(...s)}else{let s=e[i.kit.slice(8)];if(!s)throw new Error(`level ${r.id}: no code for the piece kind "${i.kit}" (${i.id})`);s(t,i,r)}for(;n.length<t.length;)n.push(i.id)}return{boxes:t,owner:n}}function qn(r,e){let t=r.room,{boxes:n}=un(r,e),i={name:t.name,label:r.label,style:r.style??t.name,boxes:n,inside:{min:cn(t.inside.min),max:cn(t.inside.max)},openings:t.openings.map(s=>({axis:s.axis,at:s.at,u:[s.u[0],s.u[1]],v:[s.v[0],s.v[1]]})),sun:{dir:cn(t.sun.dir).normalize(),colour:t.sun.colour,intensity:t.sun.intensity,soft:t.sun.soft},fill:{...t.fill},bounce:{pos:[...t.bounce.pos],colour:t.bounce.colour,intensity:t.bounce.intensity},lamps:t.lamps.map(s=>({pos:[s.pos[0],s.pos[1],s.pos[2]],colour:s.colour,intensity:s.intensity})),sconces:t.sconces.map(s=>({at:[...s.at],out:[...s.out]})),sky:{...t.sky},shafts:{...t.shafts},air:{...t.air},wind:t.wind,beds:t.beds.map(s=>({x:[...s.x],z:[...s.z],y:s.y})),trees:t.trees.map(s=>({...s})),exposure:t.exposure,start:{feet:[...t.start.feet],yaw:t.start.yaw}};return t.shadowReach!==void 0&&(i.shadowReach=t.shadowReach),i}function Nr(r){let e=r;if(!e||typeof e!="object"||Array.isArray(e))return"Not a level file";if(e.format!==Gc)return`Not a level file (format "${String(e.format)}")`;if(e.version!==Lr)return`Version ${String(e.version)}: this page reads ${Lr}`;if(typeof e.id!="string"||!Array.isArray(e.pieces)||!e.room)return"Not a level file (no id, room or pieces)";if(e.style!==void 0&&!Object.prototype.hasOwnProperty.call(Ir,e.style))return`No style called "${String(e.style)}" (there is: ${Object.keys(Ir).join(", ")})`;let t=new Set;for(let n of e.pieces){if(!n||typeof n.id!="string"||typeof n.kit!="string")return"A piece without an id or kit";if(t.has(n.id))return`Two pieces called "${n.id}"`;if(t.add(n.id),n.kit!=="box"&&!n.kit.startsWith("special:")&&!cs(n.kit))return`Piece "${n.id}": no kit called "${n.kit}"`;if(n.kit==="box"||n.min&&n.max){let i=n,s=o=>Array.isArray(o)&&o.length===3&&o.every(a=>typeof a=="number"&&Number.isFinite(a));if(!s(i.min)||!s(i.max))return`Piece "${n.id}": min and max must be three numbers`;if(i.min.some((o,a)=>o>i.max[a]))return`Piece "${n.id}": min is past max`}}return null}var Dr={centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,altarTop:1.45,hole:1,walk:.7,roof:10.5,arch:{from:11,z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:2.6},us=r=>{let e=r?.params??{};return{...Dr,...e,arch:{...Dr.arch,...e.arch??{}}}},hs=r=>{let e=r.room.sun.dir;return[e[0]/e[1],e[2]/e[1]]};function fs(r,e){let t=r.inradius,n=[r.centre[0],r.centre[1]],i=r.wallTop,s=r.courses,o=r.course,a=i+s*o,l=r.altarTop,c=[e[0]*(a-l),e[1]*(a-l)],h=[n[0]+c[0],n[1]+c[1]],f=r.hole;return{centre:n,inradius:t,wallTop:i,courses:s,course:o,crown:a,oculus:[h[0]-f,h[0]+f,h[1]-f,h[1]+f],oculusCentre:h,oculusRadius:f,lean:c,pool:{x:[n[0]-2.7,n[0]+2.7],z:[n[1]-2.7,n[1]+2.7]},island:[n[0]-1.1,n[0]+1.1,n[1]-1.1,n[1]+1.1],altar:[n[0],l,n[1]],arch:{x:[r.arch.from,n[0]-t],z:[r.arch.z[0],r.arch.z[1]],y:[r.arch.y[0],r.arch.y[1]],spring:r.arch.spring,lintel:r.arch.lintel},stela:{x:[n[0]+t-.9,n[0]+t-.55],z:[n[1]-.55,n[1]+.55],height:r.stela}}}var we=.6,qc=(r,e,t,n,i,s,o="block")=>({min:new L(Math.min(r,n),Math.min(e,i),Math.min(t,s)),max:new L(Math.max(r,n),Math.max(e,i),Math.max(t,s)),kind:o});function Yc(r,e,t,n){let[i,s]=e.centre,o=e.inradius,a=e.arch.x[0],l=(q,j,oe,ae,ce,de,be="hidden")=>{let D=qc(q,j,oe,ae,ce,de,be);return D.refuse=!0,r.push(D),D},[c,h]=e.arch.x,[f,p]=e.arch.z;l(c,-we,f,h,t,p,"floor"),l(c,t,f,h,e.arch.spring,f+.04,"accent"),l(c,t,p-.04,h,e.arch.spring,p,"accent");let g=4,x=(e.arch.y[1]-e.arch.spring)/g,y=(p-f-.4)/2/g;for(let q=0;q<g;q++){let j=e.arch.spring+q*x;l(c,j,f,h,j+x,f+y*(q+1),"accent"),l(c,j,p-y*(q+1),h,j+x,p,"accent")}let S=h-.02;l(c,e.arch.y[1],f,h,e.arch.y[1]+e.arch.lintel,p,"accent"),l(c,e.arch.y[1]+e.arch.lintel,f,a+we,n,p,"block"),l(a+we,e.arch.y[1]+e.arch.lintel,f,S,e.wallTop,p,"block"),l(c-.07,t,f-.32,c,e.arch.y[1],f,"accent"),l(c-.07,t,p,c,e.arch.y[1],p+.32,"accent"),l(c-.07,e.arch.y[1],f-.32,c,e.arch.y[1]+.32,p+.32,"accent"),l(a+we,0,f-we,S,e.wallTop,f,"block"),l(a+we,0,p,S,e.wallTop,p+we,"block");let E=[e.pool.x[0],e.pool.x[1],e.pool.z[0],e.pool.z[1]];r.push(...ls(i-o,i+o,s-o,s+o,-we,t,[E],"hidden").map(q=>(q.refuse=!0,q))),l(e.pool.x[0],-we,e.pool.z[0],e.pool.x[1],0,e.pool.z[1],"floor"),l(i-o-we,0,s-o,i-o,e.wallTop,f),l(i-o-we,0,p,i-o,e.wallTop,s+o),l(i+o,0,s-o-we,i+o+we,e.wallTop,s+o+we),l(i-o-we,0,s-o-we,i+o,e.wallTop,s-o),l(i-o-we,0,s+o,i+o,e.wallTop,s+o+we);let N=o*Math.tan(Math.PI/8),V=6;for(let[q,j]of[[1,1],[1,-1],[-1,1],[-1,-1]])for(let oe=0;oe<V;oe++){let ae=N+(o-N)*oe/V,ce=N+(o-N)*(oe+1)/V,de=o+N-(ae+ce)/2,[be,D]=[i+q*ae,i+q*o].sort((Q,G)=>Q-G),[W,Y]=[s+j*de,s+j*o].sort((Q,G)=>Q-G);l(be,0,W,D,e.wallTop,Y)}let[P,M,U,F]=e.island;l(P,-we,U,M,t,F,"accent"),l(P-.45,0,s-.5,P,.35,s+.5,"accent"),l(e.pool.x[0],0,s-.8,e.pool.x[0]+.45,.35,s+.8,"accent"),l(i-.65,t,s-.4,i+.65,e.altar[1],s+.4),l(e.stela.x[0],t,e.stela.z[0],e.stela.x[1],t+e.stela.height,e.stela.z[1])}function Ur(r,e,t){let n=us(e);Yc(r,fs(n,hs(t)),n.walk,n.roof)}var I=(r,e,t,n,i,s,o="block")=>({min:new L(Math.min(r,n),Math.min(e,i),Math.min(t,s)),max:new L(Math.max(r,n),Math.max(e,i),Math.max(t,s)),kind:o}),R=.6;function ds(r,e,t,n,i=!0){let s=[I(-r-R,-R,-e-R,r+R,0,e+R,"floor")];if(i&&s.push(I(-r-R,t,-e-R,r+R,t+R,e+R,"wall")),s.push(I(-r-R,0,-e-R,-r,t,e+R,"wall"),I(-r,0,-e-R,r,t,-e,"wall"),I(-r,0,e,r,t,e+R,"wall")),!n.length)s.push(I(r,0,-e,r+R,t,e,"wall"));else{let o=Math.min(...n.map(c=>c.y0)),a=Math.max(...n.map(c=>c.y1));s.push(I(r,0,-e,r+R,o,e,"wall"),I(r,a,-e,r+R,t,e,"wall"));let l=-e;for(let c of n)c.y0>o&&s.push(I(r,o,c.z-c.w/2,r+R,c.y0,c.z+c.w/2,"wall")),c.y1<a&&s.push(I(r,c.y1,c.z-c.w/2,r+R,a,c.z+c.w/2,"wall")),s.push(I(r,o,l,r+R,a,c.z-c.w/2,"wall")),l=c.z+c.w/2;s.push(I(r,o,l,r+R,a,e,"wall"))}return s}var $c=(r,e)=>e.map(t=>({axis:0,at:r,u:[t.y0,t.y1],v:[t.z-t.w/2,t.z+t.w/2]}));function ht(r,e,t,n,i,s="accent",o=.14){let a=[I(r,0,e,t,i,e+o,s),I(r,0,n-o,t,i,n,s),I(r,0,e+o,r+o,i,n-o,s),I(t-o,0,e+o,t,i,n-o,s),I(r+o,0,e+o,t-o,i-.08,n-o,"soil")],l={x:[r+o,t-o],z:[e+o,n-o],y:i-.08};return{list:a,bed:l}}var Zc=()=>{let n=[-5.4,-1.8,1.8,5.4].map(a=>({z:a,w:1.1,y0:1.2,y1:6.6})),i=ds(9,8,8,n);i.push(I(-9,3.7,-8,9,4,-4.4),I(-9,4,-4.62,9,5.05,-4.4),I(-4.35,0,-5.1,-3.65,3.7,-4.4),I(3.65,0,-5.1,4.35,3.7,-4.4),I(2.2,0,.6,4.6,.9,3),I(2.8,.9,1.1,4,1.7,2.5),I(-6.2,0,1.4,-3.6,.45,4.2),I(-7.4,0,-2.6,-5.6,2.4,-.8),I(-9,0,-8,-9+.06,.12,8,"trim"),I(-9,0,8-.06,9,.12,8,"trim"));for(let a of[-1.6,2.6])i.push(I(-9,0,a-.38,-9+.34,8,a+.38,"accent"));for(let a of[-4.8,4.8])i.push(I(a-.38,0,8-.34,a+.38,8,8,"accent"));for(let a of[-.2,4])i.push(I(-9,8-.7,a-.24,9,8,a+.24,"accent"));for(let a of[-4.5,0,4.5])i.push(I(a-.24,8-.7,-4.4,a+.24,8,8,"accent"));i.push(I(-9,3.55,-4.48,9,3.7,-4.3,"accent"));let s=ht(-9+.34,4.1,-7.1,7.6,.62),o=ht(7.6,-1,9,1,.5);return i.push(...s.list,...o.list),{name:"hall",label:"Hall",boxes:i,inside:{min:new L(-9,0,-8),max:new L(9,8,8)},openings:$c(9,n),sun:{dir:new L(1,.5,.22).normalize(),colour:"#ffb46e",intensity:7.5,soft:3},fill:{sky:"#b49c84",ground:"#8a6a50",intensity:.5},bounce:{pos:[0,2.8,-.5],colour:"#ffa860",intensity:45},lamps:[],sconces:[],sky:{low:"#ffb46a",high:"#7f9cd8",glow:3},shafts:{colour:"#ffb26b",strength:.95},air:{tint:"#b49a7c",amount:.07},wind:.35,beds:[s.bed,o.bed],trees:[],exposure:1.25,start:{feet:[0,0,6.5],yaw:0}}},Jc=()=>{let n=[-4.6,0,4.6],i=n.map(c=>({z:c,w:2.4,y0:.7,y1:6})),s=ds(10,8,7,i);s.push(I(-2.5,0,-1.6,3.5,3.4,-1.3),I(-2.6,3.4,-1.66,3.6,3.52,-1.24,"accent"),I(-7.5,0,2.5,-6.3,1.1,3.7),I(-7.5,0,-5.5,-6.3,.9,-4.3),I(5.8,0,4,6.8,1,5),I(-10,0,-8,10,.1,-8+.05,"trim"),I(-10,0,-8,-10+.05,.1,8,"trim"),I(-10,0,8-.05,10,.1,8,"trim"));let o=[];for(let c of n){s.push(I(10,.7,c-.07,10+R,6,c+.07,"trim"),I(10,4.3,c-1.2,10+R,4.44,c+1.2,"trim"),I(10-.22,.6,c-1.32,10,.7,c+1.32,"trim"));for(let[h,f]of[[c-1.2,c-.07],[c+.07,c+1.2]])for(let[p,g]of[[.7,4.3],[4.44,6]])o.push({axis:0,at:10,u:[p,g],v:[h,f]})}for(let c=-7.5;c<=7.5;c+=2.5)s.push(I(c-.13,7-.42,-8,c+.13,7,8,"accent"));let a=ht(-10,-8,-3.2,-8+.9,.45,"accent"),l=ht(5.4,-6.2,7.8,-3.8,.62,"accent");return s.push(...a.list,...l.list),{name:"gallery",label:"Gallery",boxes:s,inside:{min:new L(-10,0,-8),max:new L(10,7,8)},openings:o,sun:{dir:new L(1,.5,.6).normalize(),colour:"#fff0da",intensity:3.8,soft:2.5},fill:{sky:"#e8ecf2",ground:"#c9b8a2",intensity:1.15},bounce:{pos:[2,2.6,.5],colour:"#ffe2c0",intensity:32},lamps:[],sconces:[],sky:{low:"#fff4e4",high:"#b8d0f2",glow:2.6},shafts:{colour:"#fff0dc",strength:.55},air:{tint:"#e4e6ea",amount:.06},wind:.3,beds:[a.bed,l.bed],trees:[{x:6.6,z:-5,y:.54,size:.8,seed:11}],exposure:1.05,start:{feet:[0,0,6],yaw:.15}}},Kc=()=>{let n=[I(-11-R,-R,-7-R,11+R,0,7+R,"floor"),I(-11-R,10,-7-R,11+R,10+R,-1.1,"wall"),I(-11-R,10,1.1,11+R,10+R,7+R,"wall"),I(-11-R,10,-1.1,-7,10+R,1.1,"wall"),I(7,10,-1.1,11+R,10+R,1.1,"wall"),I(-11-R,0,-7-R,-11,10,7+R,"wall"),I(11,0,-7-R,11+R,10,7+R,"wall"),I(-11,0,-7-R,11,10,-7,"wall"),I(-11,0,7,11,10,7+R,"wall")],i=[-6,-2,2,6];for(let c of i)for(let h of[-3.8,3.8])n.push(I(c-.45,0,h-.45,c+.45,10,h+.45)),n.push(I(c-.6,0,h-.6,c+.6,.55,h+.6,"accent"),I(c-.6,6.7,h-.6,c+.6,7.05,h+.6,"accent"));for(let c of[-3.8,3.8])n.push(I(-6.45,7.05,c-.42,6.45,7.75,c+.42,"accent"));n.push(I(-11,7.05,-7,-11+.18,7.4,7,"accent"),I(11-.18,7.05,-7,11,7.4,7,"accent"),I(-11,7.05,-7,11,7.4,-7+.18,"accent"),I(-11,7.05,7-.18,11,7.4,7,"accent"));let s=[-3.5,0,3.5];for(let c of s)n.push(I(c-.17,10-.45,-1.1,c+.17,10,1.1,"accent"));n.push(I(-1.6,0,-.9,1.6,.55,-.72,"accent"),I(-1.6,0,.72,1.6,.55,.9,"accent"),I(-1.6,0,-.72,-1.42,.55,.72,"accent"),I(1.42,0,-.72,1.6,.55,.72,"accent"),I(-1.42,0,-.72,1.42,.4,.72,"water")),n.push(I(-11,2.6,-4.3,-11+.25,3.1,-3.7,"glow"),I(11-.25,2.6,3.7,11,3.1,4.3,"glow")),n.push(I(-11,2.45,-4.4,-11+.32,2.6,-3.6,"accent"),I(11-.32,2.45,3.6,11,2.6,4.4,"accent"));let o=ht(-9.4,-7,-4.4,-7+.8,.42),a=ht(4.4,7-.8,9.4,7,.42);n.push(...o.list,...a.list);let l=[[-7,-3.67],[-3.33,-.17],[.17,3.33],[3.67,7]];return{name:"night",label:"Night",boxes:n,inside:{min:new L(-11,0,-7),max:new L(11,10,7)},openings:l.map(c=>({axis:1,at:10,u:c,v:[-1.1,1.1]})),sun:{dir:new L(.28,1,.12).normalize(),colour:"#8fb0ff",intensity:3.6,soft:2},fill:{sky:"#26366a",ground:"#1e1712",intensity:.5},bounce:{pos:[0,2.6,0],colour:"#7f9cff",intensity:14},lamps:[{pos:[-11+.6,2.85,-4],colour:"#ffa04a",intensity:30},{pos:[11-.6,2.85,4],colour:"#ffa04a",intensity:30}],sconces:[...[[-2,-3.8],[6,-3.8],[-6,3.8],[2,3.8],[6,3.8]].map(([c,h])=>({at:[c,2.45,h-Math.sign(h)*.456],out:[0,0,-Math.sign(h)]})),{at:[-11+.004,2.6,0],out:[1,0,0]},{at:[11-.004,2.6,0],out:[-1,0,0]}],sky:{low:"#1a2448",high:"#0a1024",glow:.6},shafts:{colour:"#9cb8ff",strength:1.2},air:{tint:"#2e3a5c",amount:.12},wind:.25,beds:[o.bed,a.bed],trees:[],exposure:1.35,start:{feet:[-8.5,0,4.6],yaw:-.95}}},jc=()=>{let n=ds(12,9,7.5,[],!1);n.push(I(-12,0,-9,12,3.6,-5.6),I(-3,0,1,-1,4.2,3),I(4,0,-1.5,7.5,1.2,1.5),I(5,1.2,-.8,6.6,2,.8),I(-9,0,3,-6,.6,6),I(8.5,0,5,10.5,5.5,7)),n.push(I(-12,3.6,-5.8,12,3.78,-5.5,"accent"));for(let a of[-9,-3.5,2,7.5])n.push(I(a-.28,3.6,-6.4,a+.28,6.9,-5.84,"accent")),n.push(I(a-.1,6.9,-9,a+.1,7.15,-5.6));n.push(I(-12,6.9,-6.35,12,7.2,-5.9,"accent")),n.push(I(-12-R,7.5,-9-R,12+R,7.5+.35,-9+.25,"accent"),I(-12-R,7.5,9-.25,12+R,7.5+.35,9+R,"accent"),I(-12-R,7.5,-9,-12+.25,7.5+.35,9,"accent"),I(12-.25,7.5,-9,12+R,7.5+.35,9,"accent"));let i=ht(-8.2,-4.2,-4.8,-.8,.6,"accent",.22);n.push(...i.list,I(-6.72,.52,-2.72,-6.28,3,-2.28,"hidden"));let s=ht(-12,-5.6,-11,2.6,.4,"accent");n.push(...s.list,I(-11.68,.32,-1.68,-11.32,2.6,-1.32,"hidden"));let o=ht(4.6,3.9,7.4,6.7,.55,"accent",.2);return n.push(...o.list,I(5.78,.47,5.08,6.22,3,5.52,"hidden")),{name:"court",label:"Courtyard",boxes:n,inside:{min:new L(-12,0,-9),max:new L(12,7.5+20,9)},openings:[],sun:{dir:new L(-.7,.85,.3).normalize(),colour:"#ffefd6",intensity:7.5,soft:1.5},fill:{sky:"#b0c8ec",ground:"#d8a878",intensity:1.25},bounce:{pos:[0,2.6,1],colour:"#ffe4c8",intensity:18},lamps:[],sconces:[],sky:{low:"#d8ecff",high:"#3d7fe0",glow:1.5},shafts:{colour:"#ffffff",strength:0},air:{tint:"#d6e4f2",amount:.05},wind:1,beds:[i.bed,s.bed,o.bed],trees:[{x:-6.5,z:-2.5,y:.52,size:1.5,seed:3},{x:6,z:5.3,y:.47,size:1.35,seed:8},{x:-11.5,z:-1.5,y:.32,size:1,seed:5}],exposure:.95,start:{feet:[0,0,7.5],yaw:0}}};function Yn(r,e,t,n,i,s,o,a){let l=[],c=[...new Set([r,e,...o.flatMap(h=>[h[0],h[1]])])].filter(h=>h>=r&&h<=e).sort((h,f)=>h-f);for(let h=0;h<c.length-1;h++){let[f,p]=[c[h],c[h+1]],g=o.filter(y=>y[0]<p-1e-6&&y[1]>f+1e-6).sort((y,S)=>y[2]-S[2]),x=t;for(let y of g)y[2]>x&&l.push(I(f,i,x,p,s,y[2],a)),x=Math.max(x,y[3]);x<n&&l.push(I(f,i,x,p,s,n,a))}return l}var et={x:11,z:9.8,roof:10.5},Qc=.875,ge=r=>Math.round(r*Qc*100)/100,hn=(r,e,t,n,i)=>{let s=r+.22*(et.roof-i),o=e+.34*(et.roof-i);return[s-t,s+t,o-n,o+n].map(a=>Math.round(a*100)/100)},wg=(()=>{let e=[et.x+1.2+4.9,-.5],t=4.6,n=6,i=.5,s=t+n*i,o=1.45,a=[.22,.34],l=[a[0]*(s-o),a[1]*(s-o)],c=[e[0]+l[0],e[1]+l[1]],h=1;return{centre:e,inradius:4.9,wallTop:t,courses:n,course:i,crown:s,oculus:[c[0]-h,c[0]+h,c[1]-h,c[1]+h],oculusCentre:c,oculusRadius:h,lean:l,pool:{x:[e[0]-2.7,e[0]+2.7],z:[e[1]-2.7,e[1]+2.7]},island:[e[0]-1.1,e[0]+1.1,e[1]-1.1,e[1]+1.1],altar:[e[0],o,e[1]],arch:{x:[et.x,e[0]-4.9],z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:{x:[e[0]+4.9-.9,e[0]+4.9-.55],z:[e[1]-.55,e[1]+.55],height:2.6}}})(),Fr=(()=>{let r=as;return fs(us(r.pieces.find(e=>e.kit==="special:side-chamber")),hs(r))})(),Tg={walk:.7,water:.45,pool:Fr.pool,channel:{x:[0,0],z:[0,0]},side:Fr,hall:{x:et.x,z:et.z},roof:et.roof,oculus:hn(ge(-.2),ge(-2.4),1.2,1.2,.7),collapse:hn(ge(2.45),ge(1.88),.7,1.3,.7),lightHole:hn(ge(-4.9),ge(-7.3),.75,.65,.7),block:{x:[ge(-6.1)-.95,ge(-6.1)+.95],z:[ge(-6.9)-.7,ge(-6.9)+.7],top:3.2},lure:[ge(-.2),.7,ge(-2.4)],altar:[ge(-.2)+.2,.7,ge(-2.4)],gallery:{top:4.4,front:ge(-8),deck:3.9,piers:[-10.5,-7.5,-4.5,-1.5,1.5,4.5,7.5,10.5].map(ge)},door:{x:[ge(7.8)-1.3,ge(7.8)+1.3],y:[4.4,8]},galleryHole:hn(ge(7.8),ge(-10),1.4,.4,4.4),exit:{pos:[ge(7.8),4.4,-et.z],normal:[0,0,-1],width:2.6,height:3.6},entry:{pos:[0,.7,et.z],normal:[0,0,1],width:2.6,height:3.6},entrySkirt:ge(2.4)+.45+.09-.16,ledge:4.8,ledgeFrom:ge(3.05),shrine:{top:5.9,x:[-et.x,ge(-10.9)],z:[ge(2),ge(7.3)]},shrineHole:hn(ge(-11.6),ge(4.6),.3,.3,5.9),piers:[-5.2,-1.4,3.6,8.6].map(ge),parapet:5.5};var eu=[Zc(),Jc(),Kc(),jc()];var It={"side-chamber":Ur},Eg=qn(as,It),tu={walk:.7,water:.45,roof:8,nave:{x0:-9,x1:9,z0:-1,z1:6},arm:{x0:-3,x1:9,z0:-8,z1:-1},landing:{top:4.4,front:-5.6},door:{x0:2.6,x1:4.8,y0:4.4,y1:7.4},disc:{x:-3.2,z:.7,r:1.25},pool:[[-6.4,.6,-1,3.6],[.6,3,-.4,2.8],[-3.2,0,3.6,4.6],[-6,-4.6,3.6,4.4],[-3,3.6,-5.6,-1]],oculus:[-3.6,-1.9,.4,2.1],collapse:[5,8.6,-4,0],shrineHole:[-8.2,-7.4,-.6,.4],slab:[-5.3,-5,.7,3.6,-.3,1.7],panel:[-1.4,.6,4.5,7.4],altar:[-1.5,1.3,-.15],drums:[[-1.4,4.15,.45,.62],[-2.3,3.2,.47,.6],[-1.7,2.25,.4,.64]],tilt:[-6,-4.6,2.6,5.4,.3,1.15],head:[5.3,1.35,4.1],start:{feet:[-8.3,.7,4.6],yaw:-Math.PI/2}};var nu=()=>{let r=tu,e=r.walk,t=r.roof,{nave:n,arm:i,landing:s,door:o}=r,a=[],l=(M,U,F,q,j,oe,ae,ce={})=>{let de=I(M,U,F,q,j,oe,ae);return ce.seeThrough&&(de.seeThrough=!0),a.push(de),de};l(-9,-R,-8,9,0,6,"floor"),a.push(...Yn(n.x0,n.x1,n.z0,n.z1,-R,e,r.pool,"floor")),a.push(...Yn(i.x0,i.x1,s.front,i.z0+7,-R,e,r.pool,"floor")),l(-9-R,0,-8-R,i.x0,t+R,n.z0,"wall"),l(-9-R,0,n.z0,-9,t+R,3.8,"wall"),l(-9-R,0,5.4,-9,t+R,6+R,"wall"),l(-9-R,0,3.8,-9,e,5.4,"wall"),l(-9-R,2.9,3.8,-9,t+R,5.4,"wall"),l(9,0,-8-R,9+R,t+R,6+R,"wall"),l(-9,0,6,9,t+R,6+R,"wall"),l(i.x0,0,-8-R,o.x0,t,-8,"wall"),l(o.x1,0,-8-R,9,t,-8,"wall"),l(o.x0,0,-8-R,o.x1,o.y0,-8,"wall"),l(o.x0,o.y1,-8-R,o.x1,t,-8,"wall"),a.push(...Yn(i.x0,9+R,-8-R,n.z0,t,t+R,[r.collapse],"wall")),a.push(...Yn(-9-R,9+R,n.z0,6+R,t,t+R,[r.oculus,r.shrineHole],"wall")),l(-11.5,.1,3.8,-9,e,5.4,"floor"),l(-11.5,2.9,3.6,-9,3.5,5.6,"wall"),l(-11.5,e,3.4,-9,2.9,3.8,"wall"),l(-11.5,e,5.4,-9,2.9,5.8,"wall"),l(-12.1,0,3.4,-11.5,3.5,5.8,"wall"),l(o.x0-.6,3.8,-11.2,o.x1+.6,o.y0,-8-R,"wall"),l(o.x0-.6,o.y0,-11.2,o.x0,7.8,-8-R,"wall"),l(o.x1,o.y0,-11.2,o.x1+.6,7.8,-8-R,"wall"),l(o.x0-.6,o.y1,-11.2,o.x1+.6,7.8,-8-R,"wall"),l(o.x0-.2,t+R,-8-R,o.x1+.2,11,-8,"wall"),l(i.x0,0,-8,9,s.top,s.front,"block"),l(i.x0,s.top,s.front-.15,3.4,s.top+1,s.front,"hidden",{seeThrough:!0}),l(3.9,s.top,s.front-.14,4.02,s.top+.5,s.front-.02,"block"),l(r.panel[0],r.panel[2],-8,r.panel[1],r.panel[3],-7.94,"accent"),l(o.x0,o.y0,-8.45,o.x1,o.y1,-8.15,"hidden");for(let M of[-6.6,.4,6.4])l(M-.4,e,5.55,M+.4,t,6,"block");l(-3.45,e,-7,-3,t,-6.2,"block"),l(4.9,e,-1.45,5.7,t,-.65,"block"),l(-5.4,0,-.6,-1,e,2,"floor"),l(-1.8,e,-.5,-1.2,1.3,.2,"block"),l(r.slab[0],r.slab[2],r.slab[4],r.slab[1],r.slab[3],r.slab[5],"accent");for(let[M,U,F,q]of r.drums)l(M-F*.86,0,U-F*.86,M+F*.86,q,U+F*.86,"hidden");l(-1.2,.35,.85,3.6,.95,1.45,"block");{let[M,U,F,q,j,oe]=r.tilt,ae=7;for(let ce=0;ce<ae;ce++){let de=q-(q-F)*(ce+1)/ae,be=q-(q-F)*ce/ae;l(M,0,de,U,oe-(oe-j)*ce/ae,be,"hidden")}}l(4,e,2.8,6.6,1.3,5.4,"hidden"),l(4.6,1.3,3.3,6.2,2,5,"hidden"),l(6.8,e,1.6,8.2,1.05,3,"block"),l(7,e,.3,9,1.7,1.4,"hidden"),l(5.8,e,-1,7,1.4,.4,"hidden");for(let M=0;M<4;M++)l(7.2,e,-.6-M*.25,9,1.85+M*.05,-.35-M*.25,"block");l(6.4,e,-3.6,9,2.3,-1.6,"block"),l(6,e,-4.2,6.9,1.15,-3.6,"block"),l(3.8,e,-3,4.8,1,-2,"hidden"),l(-8.6,5.5,n.z0,-5.2,5.9,.6,"block"),l(-9,5.5,n.z0,-8.6,t,.6,"block"),l(-5.2,5.5,n.z0,-4.8,t,.6,"block"),l(-8.6,5.9,.45,-5.2,6.65,.6,"hidden",{seeThrough:!0});for(let M of[-8,-6.9,-5.8])l(M-.2,4.9,n.z0,M+.2,5.5,-.3,"block");l(-7.9,5.95,n.z0,-5.9,7.95,n.z0+.06,"accent"),l(-4.4,3,4.2,-2.6,3.4,6,"block"),l(-4.4,3.4,4.2,-2.6,4.3,4.35,"block"),l(-4.4,3.4,4.35,-4.25,t,6,"block"),l(-2.75,3.4,4.35,-2.6,t,6,"block"),l(-4.25,3.45,5.94,-2.75,5.85,6,"accent"),l(-4.25,5.85,5.9,-2.75,t,6,"block");for(let M of a)M.kind!=="accent"&&(M.refuse=!0);let[c,h,f,p]=r.oculus,[g,x,y,S]=r.collapse,[E,N,V,P]=r.shrineHole;return{name:"stairhall",label:"Stair Hall",boxes:a,inside:{min:new L(-9,0,-8),max:new L(9,t,6)},openings:[{axis:1,at:t,u:[c,h],v:[f,p]},{axis:1,at:t,u:[g,x],v:[y,S]},{axis:1,at:t,u:[E,N],v:[V,P]},{axis:2,at:-8,u:[o.x0,o.x1],v:[o.y0,o.y1]}],sun:{dir:new L(.06,1,.08).normalize(),colour:"#ffd8a0",intensity:10.5,soft:2},fill:{sky:"#6a8293",ground:"#40382e",intensity:.46},bounce:{pos:[-3.2,1.6,.7],colour:"#ffbd80",intensity:26},lamps:[{pos:[(o.x0+o.x1)/2,6,-7],colour:"#ffe2b0",intensity:0},{pos:[7.4,2.9,-2.2],colour:"#ffc480",intensity:22}],sconces:[],sky:{low:"#ffe4bc",high:"#8fb2dc",glow:2.2},shafts:{colour:"#ffd9a2",strength:1.1},air:{tint:"#5c6668",amount:.06},wind:.28,beds:[],trees:[],exposure:1.2,start:r.start,shadowReach:14.5}},Ag=nu(),me={current:eu[0]};function Or(r,e,t=80){let n=null,i=me.current.boxes;for(let s=0;s<i.length;s++){let o=i[s];if(o.seeThrough)continue;let a=-1/0,l=1/0,c=-1,h=0;for(let f=0;f<3;f++){let p=r.getComponent(f),g=e.getComponent(f),x=o.min.getComponent(f),y=o.max.getComponent(f);if(Math.abs(g)<1e-9){if(p<x||p>y){a=1/0;break}continue}let S=(x-p)/g,E=(y-p)/g,N=-1;S>E&&([S,E]=[E,S],N=1),S>a&&(a=S,c=f,h=N),l=Math.min(l,E)}if(!(a>l||a<0||a>t||c<0)&&(!n||a<n.distance)){let f=new L;f.setComponent(c,h),n={point:r.clone().addScaledVector(e,a),normal:f,distance:a,box:s}}}return n}function Br(r){let e=me.current.boxes[r.box],t=e.min.clone().max(me.current.inside.min),n=e.max.clone().min(me.current.inside.max);return{lo:t,hi:n}}var tt=128,Oe=new Ve(.66,1.08);var iu={min:.4,max:3.2},Hr=6,Gr=[{x:0,y:-.05,r:.32,k:90,wander:.06},{x:.1,y:.5,r:.25,k:38,wander:.14},{x:-.08,y:-.62,r:.27,k:48,wander:.12},{x:.34,y:-.22,r:.2,k:22,wander:.18},{x:-.33,y:.2,r:.2,k:26,wander:.18},{x:-.05,y:.86,r:.15,k:12,wander:.2}],Pg=Math.sqrt(Gr.reduce((r,e)=>r+e.r*e.r,0));function Wr(r){return{index:r,state:"off",pos:new L,vel:new L,acc:new L,quat:new Ye,scale:0,scaleVel:0,size:1,sizeGoal:1,goal:null,box:-1,flightTime:0,rim:new Float32Array(tt).fill(1),rimVel:new Float32Array(tt),blobs:new Float32Array(Gr.flatMap(e=>[e.x,e.y,e.r])),blobVel:new Float32Array(Hr*2),energy:1,seed:r*17.3+4.1,right:new L(1,0,0),up:new L(0,1,0),normal:new L(0,0,1)}}var Xr=r=>r^1,Zn=r=>r.size*r.scale,kr=new Ae;function su(r,e,t,n=new Ye){return kr.makeBasis(r,e,t),n.setFromRotationMatrix(kr)}function ps(r,e){let t=r.faces;if(t){let n=Math.abs(e.x)>.5?"x":Math.abs(e.y)>.5?"y":"z",i=t[(e.getComponent(n==="x"?0:n==="y"?1:2)>0?"+":"-")+n];if(i)return i==="refuses"}return!!r.refuse}function fn(r,e,t,n){if(ps(me.current.boxes[r.box],r.normal))return null;let i=r.normal.clone(),s=Math.abs(i.y)<.5?new L(0,1,0):new L(e.x,0,e.z).normalize().multiplyScalar(i.y>0?1:-1);s.lengthSq()<.5&&s.set(0,0,-1);let o=new L().crossVectors(s,i).normalize();s.crossVectors(i,o).normalize();let{lo:a,hi:l}=Br(r),c=me.current.boxes[r.box].floorAt;c!==void 0&&Math.abs(i.y)<.5&&(a.y=Math.max(a.y,c));let h=r.point.clone(),f=.06;for(let S=0;S<3;S++){if(Math.abs(i.getComponent(S))>.5)continue;let E=(l.getComponent(S)-a.getComponent(S))/2-f;t=Math.min(t,E/Math.hypot(Oe.x*o.getComponent(S),Oe.y*s.getComponent(S)))}if(t<iu.min-1e-6)return null;let p=Oe.x*t,g=Oe.y*t;for(let S=0;S<3;S++){if(Math.abs(i.getComponent(S))>.5)continue;let E=Math.hypot(p*o.getComponent(S),g*s.getComponent(S))+f,N=a.getComponent(S)+E,V=l.getComponent(S)-E;if(N>V+1e-6)return null;h.setComponent(S,Math.min(V,Math.max(N,h.getComponent(S))))}let x=me.current.boxes[r.box],y=x.floorAt??me.current.inside.min.y;Math.abs(i.y)<.5&&x.min.y<=y+.01&&h.y-g<y+.7&&(h.y=y+g+f),h.addScaledVector(i,.012);for(let S of n)if(!(S.state!=="locked"||S.seamless)&&S.normal.dot(i)>.9&&S.pos.distanceTo(h)<Oe.y*(S.size+t)*.8)return null;return{pos:h,quat:su(o,s,i),box:r.box,size:t}}var $n={a:new L,v:new L,n:new L,d:new L};var Ig={h:new L,r:new L,u:new L};function ru(r,e,t){let n=ou(r,e/Oe.x,t/Oe.y),i=Math.min(n,1);e/=i,t/=i;let s=0;for(let o=0;o<Hr;o++){let a=e-r.blobs[o*3],l=t-r.blobs[o*3+1],c=r.blobs[o*3+2];s+=c*c/(a*a+l*l+4e-4)}return 1/Math.sqrt(s)/Math.max(n,1)}var bt=Math.PI*2/tt,Lg=7.5/(bt*bt),Ng=.0016/(bt*bt*bt*bt);var Dg=.012/(bt*bt);var Ug=new Float32Array(tt),Fg=new Float32Array(tt);function ou(r,e,t){let i=(Math.atan2(t,e)+Math.PI)/(Math.PI*2)*tt-.5,s=Math.floor(i),o=i-s,a=r.rim[(s+tt)%tt],l=r.rim[(s+1+tt)%tt];return a+(l-a)*o}function Jn(r,e,t=new L){return $n.v.copy(e).sub(r.pos),t.set($n.v.dot(r.right),$n.v.dot(r.up),$n.v.dot(r.normal))}function qr(r,e,t=1){let n=Math.max(Zn(r),.001);return ru(r,e.x/n,e.y/n)<t}var au=new Ae().makeRotationY(Math.PI),zr=new Ae,Vr=new Ae,lu=new L(1,1,1),cu=new L;function ms(r,e,t=new Ae,n=!0){zr.compose(r.pos,r.quat,lu).invert();let i=n?e.size/Math.max(r.size,.001):1;return Vr.compose(e.pos,e.quat,cu.set(i,i,i)),t.copy(Vr).multiply(au).multiply(zr)}function Yr(r){let e=2166136261;for(let t=0;t<r.length;t++)e=Math.imul(e^r.charCodeAt(t),16777619);return(e>>>0).toString(16).padStart(8,"0").slice(0,6)}var vt=(r,e,t)=>new L(r,e,t),Mt=r=>[+r.x.toFixed(3),+r.y.toFixed(3),+r.z.toFixed(3)],St=(r,e)=>Math.atan2(-(e.x-r.x),-(e.z-r.z)),$r=1/60;function Nt(r={}){let e=r.tracing!==!1,t=Array.from({length:r.count??4},(D,W)=>Wr(W)),n=D=>t[Xr(D.index)],i={feet:vt(0,0,0),vel:vt(0,0,0),grounded:!1,yaw:0},s={walk:[],throws:[],marks:[],seg:null,frameN:0},o={portals:t,partner:n,state:i,tr:s,tracing:e,passes:0,near:r.near},a=()=>{e&&(s.seg=[Mt(i.feet)],s.walk.push(s.seg))},l=()=>{e&&(s.seg?s.frameN++%4===0&&s.seg.push(Mt(i.feet)):a())},c=()=>{s.throws=[],s.walk=[],s.marks=[],s.seg=null};function h(D,W,Y,Q=1.6){let G=t[D],he=Y.clone().sub(W).normalize(),$=de(W,he),K=t.filter(H=>H!==G&&H.state==="locked"),ve=$?fn($,he,Q,K):null;if(!$||!ve){let H=$?`refused (box ${$.box}, ${me.current.boxes[$.box].kind})`:"no hit";return e&&s.throws.push({index:D,from:Mt(W),at:Mt($?$.point:Y),ok:!1,box:$?.box,why:H}),{ok:!1,why:H}}return G.pos.copy(ve.pos),G.quat.copy(ve.quat),G.box=ve.box,G.size=G.sizeGoal=ve.size,G.scale=1,G.state="locked",G.right.set(1,0,0).applyQuaternion(G.quat),G.up.set(0,1,0).applyQuaternion(G.quat),G.normal.set(0,0,1).applyQuaternion(G.quat),e&&s.throws.push({index:D,from:Mt(W),at:Mt(Y),ok:!0,pos:Mt(G.pos),normal:Mt(G.normal),size:G.size,box:$.box}),{ok:!0,box:$.box,kind:me.current.boxes[$.box].kind,pos:G.pos.toArray().map(H=>+H.toFixed(2)),size:+G.size.toFixed(2),normal:G.normal.toArray().map(H=>+H.toFixed(2))}}let f=vt(0,0,0),p=vt(0,0,0),g=(D,W)=>{let Y=Oe.x*Zn(D),Q=Oe.y*Zn(D);return qr(D,W,1.35)?!0:Math.abs(D.normal.y)>.5?Math.hypot(W.x/(Y+.3),W.y/(Q+.3))<1.1:Math.abs(W.x)<Y*1.05+.3&&W.y>-Q-.7&&W.y<Q+.5},x=(D,W=i.feet.y)=>{let Y=me.current.boxes[D];for(let Q of t)if(!(Q.state!=="locked"||n(Q).state!=="locked")&&(f.copy(i.feet).y+=1.75/2,Jn(Q,f,p),!(p.z>1.2||p.z<-.6)&&g(Q,p)&&(Q.box===D||Math.abs(Q.normal.y)<.5&&p.z<.9&&Y.max.y>W+.02)))return!0;return!1},y=(D,W,Y,Q,G,he,$)=>{if($[0]<=W.min.x||he[0]>=W.max.x||$[1]<=W.min.y||he[1]>=W.max.y||$[2]<=W.min.z||he[2]>=W.max.z||x(D,G))return;let K=W.max.y-i.feet.y;if(Y!==1&&K>0&&K<=.36){i.feet.y=W.max.y+1e-4,he[1]=i.feet.y,$[1]=i.feet.y+1.75;return}let ve=Y===1?0:.3,H=Y===1?1.75:.3;Q>0?i.feet.setComponent(Y,W.min.getComponent(Y)-H-1e-4):(i.feet.setComponent(Y,W.max.getComponent(Y)+ve+1e-4),Y===1&&(i.grounded=!0)),i.vel.setComponent(Y,0),he[Y]=i.feet.getComponent(Y)-(Y===1?0:.3),$[Y]=i.feet.getComponent(Y)+(Y===1?1.75:.3)},S=(D,W)=>{if(W===0)return;let Y=D===1?Math.max(i.feet.y,i.feet.y+W):i.feet.y;i.feet.setComponent(D,i.feet.getComponent(D)+W);let Q=[i.feet.x-.3,i.feet.y,i.feet.z-.3],G=[i.feet.x+.3,i.feet.y+1.75,i.feet.z+.3],he=me.current.boxes;if(o.near){let $=o.near(Q,[G[0],G[1]+.36,G[2]]);for(let K=0;K<$.length;K++)y($[K],he[$[K]],D,W,Y,Q,G)}else for(let $=0;$<he.length;$++)y($,he[$],D,W,Y,Q,G)},E=vt(0,0,0),N=vt(0,0,0),V=new Ae,P=new Ae,M=new J,U=vt(0,0,0);function F(D,W,Y,Q,G=!1){let he=Math.sin(i.yaw),$=Math.cos(i.yaw),K=U.set(-he*W+$*Y,0,-$*W-he*Y);K.lengthSq()>1&&K.normalize(),K.multiplyScalar(Q?7:4.2);let ve=i.grounded?1-Math.exp(-D*14):1-Math.exp(-D*(K.lengthSq()>0?1.2:.05));i.vel.x+=(K.x-i.vel.x)*ve,i.vel.z+=(K.z-i.vel.z)*ve,i.grounded&&G&&(i.vel.y=6.6,i.grounded=!1),i.vel.y-=13.5*D,E.copy(i.feet).y+=1.75/2,i.grounded=!1,S(0,i.vel.x*D),S(2,i.vel.z*D),S(1,i.vel.y*D),N.copy(i.feet).y+=1.75/2;for(let H of t){if(H.state!=="locked")continue;let k=n(H);if(k.state!=="locked")continue;let ee=Jn(H,E),nt=Jn(H,N);if(!(ee.z>=.04&&nt.z<.04))continue;let Dt=(ee.z-.04)/Math.max(ee.z-nt.z,1e-6),mn=ee.clone().lerp(nt,Dt);if(!g(H,mn))continue;ms(H,k,V),ms(H,k,P,!1),M.setFromMatrix4(P);let Ce=N.clone().applyMatrix4(V).addScaledVector(k.normal,.12);i.vel.applyMatrix3(M);let Ne=i.vel.dot(k.normal);Ne<2.2&&i.vel.addScaledVector(k.normal,2.2-Ne);let it=vt(-Math.sin(i.yaw),0,-Math.cos(i.yaw)).applyMatrix3(M).normalize();return Math.hypot(it.x,it.z)>.1&&(i.yaw=Math.atan2(-it.x,-it.z)),i.feet.copy(Ce).y-=1.75/2,i.feet.y<me.current.inside.min.y&&Math.abs(k.normal.y)<.5&&(i.feet.y=me.current.inside.min.y),i.grounded=!1,o.passes++,a(),H.index}return-1}function q(D,W,Y){for(let Q=0;Q<D;Q+=$r){let G=W(Q);if(G.yaw!==void 0&&(i.yaw=G.yaw),F($r,G.ahead??0,G.side??0,!!G.run,!!G.jump),l(),Y?.())return Q}return D}let j=()=>q(1.5,()=>({})),oe=()=>t.forEach(D=>D.state="off"),ae=()=>i.feet.toArray().map(D=>+D.toFixed(2)),ce=(D,W,Y)=>{i.feet.set(D,W,Y),i.vel.set(0,0,0),a(),j()},de=Or;return Object.assign(o,{newSeg:a,note:l,clearTrace:c,throwPortal:h,overOpening:g,passing:x,moveAxis:S,step:F,run:q,settle:j,reset:oe,where:ae,put:ce,useRaycast:D=>de=D})}var Zr=1;var xs=4;var Jr=16,uu=r=>r.checks??[];function ti(r){let e=r.spots??{},n=(r.links??[]).find(o=>typeof o.top=="string")?.top??"exit",i=e[n];if(i&&Array.isArray(i.pos))return i;let s=r.pieces.find(o=>o.id===n);return s?.params&&Array.isArray(s.params.pos)?s.params:null}function _s(r,e,t,n,i=.15){let s=Math.hypot(r.normal[0],r.normal[2])||1,o=r.normal[0]/s,a=r.normal[2]/s,l=e-r.pos[0],c=n-r.pos[2],h=l*o+c*a;return h>i&&h<3&&Math.abs(-l*a+c*o)<r.width/2&&Math.abs(t-r.pos[1])<.6}function ys(r){let e=[];try{e=un(r,It).boxes.map(t=>{let n=t.faces;return[t.min.x,t.min.y,t.min.z,t.max.x,t.max.y,t.max.z,t.refuse?1:0,n?JSON.stringify(n):"",t.floorAt??"",t.seeThrough?1:0,t.tag??""].join(",")})}catch{e=["(does not build)"]}return Yr(e.join(`
`)+"|"+JSON.stringify(r.room.start)+JSON.stringify(r.room.inside)+JSON.stringify(ti(r)))}var ei=(r,e)=>({t:r.path[e*5],x:r.path[e*5+1],y:r.path[e*5+2],z:r.path[e*5+3],f:r.path[e*5+4]}),dn=r=>[+r.x.toFixed(2),+r.y.toFixed(2),+r.z.toFixed(2)];function hu(r,e,t){let n=me.current;me.current=e;try{return t.kind==="throw"?fu(r,t):du(r,e,t)}finally{me.current=n}}function Kr(r,e){return uu(r).map(t=>hu(r,e,t))}function jr(r,e){return{id:e.id,name:e.name,kind:e.kind,by:e.by,current:e.rev===ys(r)}}function fu(r,e){let t=Nt({tracing:!0}),n=t.throwPortal(0,new L(...e.eye),new L(...e.at),e.size),i=n.size??0,s=e.expect==="lands"?n.ok&&i>=(e.minSize??0)-.001&&i<=(e.maxSize??1/0)+.001:!n.ok,o=n.ok?`landed, size ${i.toFixed(2)}${n.pos?" at "+n.pos.join(","):""}`:n.why??"refused";return s=!!s,{...jr(r,e),ok:s,detail:o,trace:{walk:[],throws:t.tr.throws}}}function du(r,e,t){let n=Nt({tracing:!0,count:8}),i=n.state,s=Math.floor(t.path.length/5),o=t.goal==="exit"?ti(r):null,a=t.goal==="exit"?null:t.goal,l=()=>o?_s(o,i.feet.x,i.feet.y,i.feet.z):!!a&&i.feet.x>=a.min[0]&&i.feet.x<=a.max[0]&&i.feet.y>=a.min[1]-.05&&i.feet.y<=a.max[1]&&i.feet.z>=a.min[2]&&i.feet.z<=a.max[2],c=t.expect??"reach",h=(P,M,U)=>({...jr(r,t),ok:c==="miss"?!P&&!M.startsWith("bad"):P,detail:c==="miss"?P?`reached the goal it must miss: ${M}`:`missed, as it must (${M})`:M,secs:U,trace:{walk:n.tr.walk.filter(F=>F.length>1),throws:n.tr.throws}});if(!o&&!a)return h(!1,"bad check: no goal (the level names no exit)");let f=P=>{let M=0;for(;M+1<s&&ei(t,M+1).t<=P+1e-6;)M++;return M},p=new Map;for(let P of t.shots){let M=f(P.t);p.set(M,[...p.get(M)??[],P])}let g=new Map;for(let P of t.gone??[]){let M=f(P.t);g.set(M,[...g.get(M)??[],P.index])}let x=new Map;for(let P of t.through??[])x.set(f(P.t)+1,P.index);i.feet.set(...t.start.feet),i.vel.set(0,0,0),i.yaw=t.start.yaw,n.newSeg(),n.run(.5,()=>({}));let y=l(),S=0,E=1/60,N=P=>{for(let M of g.get(P)??[])n.portals[M]&&(n.portals[M].state="off");for(let M of p.get(P)??[]){if(!n.portals[M.index])return`a shot with portal ${M.index}`;let U=i.feet.clone();U.y+=1.62;let F=n.throwPortal(M.index,U,new L(...M.at),M.size);if(!F.ok)return`the throw at ${M.t.toFixed(1)} s from ${dn(U)} was ${F.why??"refused"}`;if(M.pos&&F.pos&&Math.hypot(F.pos[0]-M.pos[0],F.pos[1]-M.pos[1],F.pos[2]-M.pos[2])>.6)return`the throw at ${M.t.toFixed(1)} s landed at ${F.pos.join(",")}, not ${M.pos.join(",")}`}return""};{let P=N(0);if(P)return h(!1,P,S)}let V=t.secs*2+10;for(let P=1;P<s&&!y;P++){let M=ei(t,P),U=ei(t,P-1),F=Math.max(.05,M.t-U.t),q=0,j=x.get(P),oe=n.passes,ae=(U.f&Zr)!==0;for(;;){let de=M.x-i.feet.x,be=M.z-i.feet.z,D=Math.hypot(de,be),W=St(i.feet,{x:M.x,z:M.z}),Y=D>.05&&!(M.f&Jr)?1:0;if(j!==void 0&&n.passes===oe){let he=n.portals[j];if(he&&he.state==="locked"){W=St(i.feet,he.pos);let $=Math.hypot(he.pos.x-i.feet.x,he.pos.z-i.feet.z);Y=Math.abs(he.normal.y)>.5&&$<.25?0:1}}if(i.yaw=W,n.step(E,Y,0,(M.f&xs)!==0||(U.f&xs)!==0,ae),ae&&i.vel.y>0&&(ae=!1),n.note(),S+=E,q+=E,l()){y=!0;break}if(i.feet.y<e.inside.min.y-4)return h(!1,`fell out of the room at ${S.toFixed(1)} s`,S);if(S>V)return h(!1,`out of time at ${dn(i.feet)}`,S);if(j!==void 0){if(n.passes>oe)break;if(q>F+3)return h(!1,`never went through portal ${j} (at ${dn(i.feet)}, ${S.toFixed(1)} s)`,S);continue}let Q=(M.x-U.x)*de+(M.z-U.z)*be<0&&Math.hypot(M.x-U.x,M.z-U.z)>.05,G=!i.grounded;if(D<((M.f&Zr)!==0?.06:.4)||Q||G&&q>=F)break;if(q>F+3)return h(!1,`stuck at ${dn(i.feet)} on the way to ${[M.x,M.y,M.z].map(he=>+he.toFixed(2))} (${S.toFixed(1)} s)`,S)}if(y)break;let ce=N(P);if(ce)return h(!1,ce,S)}if(!y&&s){let P=ei(t,s-1);n.run(2,()=>({ahead:Math.hypot(P.x-i.feet.x,P.z-i.feet.z)>.2&&!(P.f&Jr)?1:0,run:(P.f&xs)!==0,yaw:St(i.feet,{x:P.x,z:P.z})}),()=>y=l())}return y||(n.settle(),y=l()),h(y,y?`reached the ${o?"exit":"goal"} in ${S.toFixed(1)} s`:`ended at ${dn(i.feet)} short of the ${o?"exit":"goal"}`,S)}var pu=1,$e=(r,e,t)=>[+r.toFixed(2),+e.toFixed(2),+t.toFixed(2)],pn=()=>typeof performance<"u"?performance.now():Date.now();function Qr(r){let e=me.current;me.current=r.room;try{return mu(r)}finally{me.current=e}}function mu(r){let e=pn(),t={},n=e,i=u=>{let d=pn();t[u]=Math.round((d-n)*10)/10,n=d},s=r.log??(()=>{}),o=r.room,a=o.boxes,l=a.length,c=r.cell??.25,h=o.inside,f=[],p={cells:0,regions:0,spots:0,sims:0,rays:0,phases:t},g="",x=1,y=1/0,S=1/0,E=-1/0,N=-1/0;for(let u of a)y=Math.min(y,u.min.x),S=Math.min(S,u.min.z),E=Math.max(E,u.max.x),N=Math.max(N,u.max.z);y=Math.floor(y)-1,S=Math.floor(S)-1;let V=Math.ceil(E-y)+2,P=Math.ceil(N-S)+2,M=Array.from({length:V*P},()=>[]),U=u=>Math.max(0,Math.min(V-1,Math.floor((u-y)/x))),F=u=>Math.max(0,Math.min(P-1,Math.floor((u-S)/x)));for(let u=0;u<l;u++){let d=a[u];for(let m=U(d.min.x);m<=U(d.max.x);m++)for(let _=F(d.min.z);_<=F(d.max.z);_++)M[m*P+_].push(u)}let q=new Int32Array(l),j=0,oe=[],ae=(u,d,m,_)=>{j++,oe.length=0;for(let v=U(u);v<=U(m);v++)for(let b=F(d);b<=F(_);b++){let T=M[v*P+b];for(let w=0;w<T.length;w++){let A=T[w];q[A]!==j&&(q[A]=j,oe.push(A))}}return oe.sort((v,b)=>v-b),oe},ce=new Map,de=(u,d)=>{let m=U(u[0]),_=U(d[0]),v=F(u[2]),b=F(d[2]),T=((m*P+v)*4+(_-m))*4+(b-v),w=ce.get(T);return w||ce.set(T,w=ae(u[0],u[2],d[0],d[2]).slice()),w},be=new Int32Array(l),D=0;function W(u,d,m,_,v,b){p.rays++,D++;let T=-1,w=1/0,A=-1,O=0,C=U(u),z=F(m),Z=_>0?1:-1,X=b>0?1:-1,te=Math.abs(_)>1e-12?x/Math.abs(_):1/0,pe=Math.abs(b)>1e-12?x/Math.abs(b):1/0,fe=Math.abs(_)>1e-12?((_>0?y+(C+1)*x:y+C*x)-u)/_:1/0,_e=Math.abs(b)>1e-12?((b>0?S+(z+1)*x:S+z*x)-m)/b:1/0,Ge=0;for(;;){let Se=M[C*P+z];for(let We=0;We<Se.length;We++){let at=Se[We];if(be[at]===D)continue;be[at]=D;let Ke=a[at];if(Ke.seeThrough)continue;let Ct=-1/0,_i=1/0,yi=-1,qs=0,Ys=!1;for(let je=0;je<3;je++){let Mn=je===0?u:je===1?d:m,bi=je===0?_:je===1?v:b,$s=je===0?Ke.min.x:je===1?Ke.min.y:Ke.min.z,Zs=je===0?Ke.max.x:je===1?Ke.max.y:Ke.max.z;if(Math.abs(bi)<1e-9){if(Mn<$s||Mn>Zs){Ys=!0;break}continue}let en=($s-Mn)/bi,Sn=(Zs-Mn)/bi,Js=-1;if(en>Sn){let Mo=en;en=Sn,Sn=Mo,Js=1}en>Ct&&(Ct=en,yi=je,qs=Js),_i=Math.min(_i,Sn)}Ys||Ct>_i||Ct<0||yi<0||(Ct<w||Ct===w&&at<T)&&(T=at,w=Ct,A=yi,O=qs)}let ot=Math.min(fe,_e);if(w<=ot+1e-9||ot===1/0)break;if(Ge=ot,fe<_e){if(C+=Z,fe+=te,C<0||C>=V)break}else if(z+=X,_e+=pe,z<0||z>=P)break}return T<0?null:{box:T,t:w,axis:A,sign:O}}let Y=Math.floor((h.min.x-3)/c)*c,Q=h.max.x+3,G=Math.floor((h.min.z-3)/c)*c,he=h.max.z+3,$=Math.ceil((Q-Y)/c)+1,K=Math.ceil((he-G)/c)+1,ve=Array.from({length:$*K},()=>[]),H=[],k=[],ee=[],nt=[],Dt=[],mn=[],Ce=[];for(let u=0;u<$;u++)for(let d=0;d<K;d++){let m=Y+u*c,_=G+d*c;Ce.length=0;for(let A of ae(m-.3,_-.3,m+.3,_+.3)){let O=a[A];m+.3<=O.min.x||m-.3>=O.max.x||_+.3<=O.min.z||_-.3>=O.max.z||Ce.push([O.min.y,O.max.y,A])}if(!Ce.length)continue;Ce.sort((A,O)=>A[0]-O[0]);let v=Ce[0][0],b=Ce[0][1],T=Ce[0][2],w=[];for(let A=1;A<Ce.length;A++)Ce[A][0]<=b+1e-6?Ce[A][1]>b&&(b=Ce[A][1],T=Ce[A][2]):(w.push([v,b,T]),v=Ce[A][0],b=Ce[A][1],T=Ce[A][2]);w.push([v,b,T]);for(let A=0;A<w.length;A++){let O=w[A][1],C=A+1<w.length?w[A+1][0]:1/0;if(C-O<1.75+2e-4||O>h.max.y-1.75||O<h.min.y-1)continue;let z=H.length;H.push(m),k.push(O),ee.push(_),nt.push(u*K+d),Dt.push(C),mn.push(w[A][2]),ve[u*K+d].push(z)}}let Ne=H.length;p.cells=Ne;let it=(u,d)=>{let m=Math.round((u-Y)/c),_=Math.round((d-G)/c);return m<0||_<0||m>=$||_>=K?-1:m*K+_},wt=(u,d,m,_=.12,v=1)=>{let b=Math.round((u-Y)/c),T=Math.round((m-G)/c),w=-1,A=1/0;for(let O=b-v;O<=b+v;O++)for(let C=T-v;C<=T+v;C++)if(!(O<0||C<0||O>=$||C>=K))for(let z of ve[O*K+C]){if(Math.abs(k[z]-d)>_)continue;let Z=(H[z]-u)**2+(ee[z]-m)**2+(k[z]-d)**2;Z<A&&(A=Z,w=z)}if(w<0&&v===1&&_<.36)return wt(u,d,m,.36+.05,2);if(w<0&&v===2){for(let O=b-2;O<=b+2;O++)for(let C=T-2;C<=T+2;C++)if(!(O<0||C<0||O>=$||C>=K))for(let z of ve[O*K+C])k[z]<=d+.05&&(w<0||k[z]>k[w])&&(w=z)}return w},vs=u=>H[u]<h.min.x||H[u]>h.max.x||ee[u]<h.min.z||ee[u]>h.max.z;i("cells");let Yt=new Int32Array(Ne).map((u,d)=>d),ii=u=>{for(;Yt[u]!==u;)u=Yt[u]=Yt[Yt[u]];return u},si=[],gn=Array.from({length:Ne},()=>[]),ri=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];for(let u=0;u<Ne;u++){let d=nt[u],m=Math.floor(d/K),_=d%K;for(let v=0;v<8;v++){let b=m+ri[v][0],T=_+ri[v][1];if(b<0||T<0||b>=$||T>=K){gn[u].push(v);continue}let w=!1,A=-1;for(let O of ve[b*K+T]){let C=k[O]-k[u];if(Math.abs(C)<=.36+.001){let z=Math.max(k[O],k[u]),Z=k[O]<k[u]?O:u;if(Dt[Z]>=z+1.75&&(w=!0,O>u)){let X=ii(u),te=ii(O);X!==te&&(Yt[X]=te)}}else C<0&&Dt[O]>=k[u]+1.75&&(A=A<0||k[O]>k[A]?O:A)}w||(gn[u].push(v),A>=0&&v<4&&si.push([u,A]))}}let ue=new Int32Array(Ne),$t=new Map;for(let u=0;u<Ne;u++){let d=ii(u);$t.has(d)||$t.set(d,$t.size),ue[u]=$t.get(d)}let Me=$t.size;p.regions=Me;let Ut=Array.from({length:Me},()=>[]);for(let u=0;u<Ne;u++)Ut[ue[u]].push(u);let Zt=Array.from({length:Me},()=>new Map),Ms=(u,d,m)=>{let _=ue[u],v=ue[d];return _===v||Zt[_].has(v)?!1:(Zt[_].set(v,{a:u,b:d,kind:m}),!0)};for(let[u,d]of si)Ms(u,d,"drop");i("walks");let Be=Nt({tracing:!1,near:de});Be.useRaycast((u,d)=>{let m=W(u.x,u.y,u.z,d.x,d.y,d.z);if(!m)return null;let _=new L;return _.setComponent(m.axis,m.sign),{point:u.clone().addScaledVector(d,m.t),normal:_,distance:m.t,box:m.box}});let se=Be.state,Jt=u=>{let d=new Set([u]),m=[u];for(;m.length;){let _=m.pop();for(let v of Zt[_].keys())d.has(v)||(d.add(v),m.push(v))}return d},oi=[];{let u={min:new L(-60,-1,-5),max:new L(0,0,5),kind:"floor"},d=me.current;me.current={...o,boxes:[u],inside:{min:new L(-100,-100,-100),max:new L(100,100,100)}};let m=Nt({tracing:!1});m.state.feet.set(-30,1e-4,0),m.state.grounded=!0;let _=0,v=!1;for(let b=0;b<8;b+=1/60){let T=m.state.feet.x>-.3-.05;if(m.state.yaw=-Math.PI/2,m.step(1/60,1,0,!0,T&&!v),T&&!v&&m.state.vel.y>0&&(v=!0,_=m.state.feet.x),v&&oi.push({d:m.state.feet.x-_,h:m.state.feet.y}),m.state.feet.y<-12)break}me.current=d}let Ss=Math.max(...oi.map(u=>u.h)),xn=[];for(let u=0;-12+u*.05<=Ss+.36+.05;u++){let d=-12+u*.05,m=-1/0;for(let _ of oi)_.h>=d-.36&&(m=Math.max(m,_.d));xn.push(m)}let ws=u=>u<-12?xn[0]:xn[Math.min(xn.length-1,Math.floor((u+12)/.05))]??-1/0,no=ws(-12),ai=[];{let u=me.current;me.current={...o,boxes:[],inside:{min:new L(-1e3,-1e3,-1e3),max:new L(1e3,1e3,1e3)}};let d=Nt({tracing:!1});d.state.feet.set(0,0,0),d.state.yaw=0;for(let m=0;m<240;m++)d.step(1/60,1,0,!0),d.state.vel.y=0,ai.push(-d.state.feet.z);me.current=u}let Ts=u=>ai[Math.max(0,Math.min(ai.length-1,Math.round(u*60)))],Es=[];for(let u=0;u<Ne;u++){if(!gn[u].length)continue;let d=nt[u],m=Math.floor(d/K),_=d%K;(m+_)%2||Es.push(u)}let Kt=2,li=new Map,io=(u,d)=>(Math.floor(u/Kt)+512)*4096+Math.floor(d/Kt)+512;for(let u=0;u<Ne;u++){if(!gn[u].length)continue;let d=io(H[u],ee[u]),m=li.get(d);m||li.set(d,m=[]),m.push(u)}let ci=new Map,_n=Math.ceil(Math.min(no+1,9)/Kt);for(let u of Es){let d=ue[u],m=Math.floor(H[u]/Kt),_=Math.floor(ee[u]/Kt);for(let v=m-_n;v<=m+_n;v++)for(let b=_-_n;b<=_+_n;b++){let T=li.get((v+512)*4096+b+512);if(T)for(let w of T){let A=ue[w];if(A===d)continue;let O=k[w]-k[u];if(O>Ss+.36)continue;let C=Math.hypot(H[w]-H[u],ee[w]-ee[u]),z=ws(O)+2*.3+.3-C;if(z<0)continue;let Z=d+">"+A,X=ci.get(Z);X||ci.set(Z,X=[]);let te=X.findIndex(pe=>Math.abs(H[pe.a]-H[u])+Math.abs(ee[pe.a]-ee[u])<1);if(te>=0)z>X[te].m&&(X[te]={a:u,b:w,m:z});else if(X.length<4)X.push({a:u,b:w,m:z});else{let pe=0;for(let fe=1;fe<4;fe++)X[fe].m<X[pe].m&&(pe=fe);z>X[pe].m&&(X[pe]={a:u,b:w,m:z})}}}}let so=(u,d,m)=>{let _=0;for(let v=c;v<=2+1e-6;v+=c){let b=wt(H[u]-d*v,k[u],ee[u]-m*v,.36);if(b<0||ue[b]!==ue[u])break;_=v}return _},ro=(u,d,m)=>{p.sims++,p.sim_jump=(p.sim_jump??0)+1,Be.reset();let _=H[d]-H[u],v=ee[d]-ee[u],b=Math.hypot(_,v)||1,T=_/b,w=v/b,A=m==="stand"?0:so(u,T,w),O=m==="early"?.6:0;se.feet.set(H[u]-T*A,k[u]+1e-4,ee[u]-w*A),se.vel.set(0,0,0),se.grounded=!0,se.yaw=St({x:0,z:0},{x:T,z:w});let C=!1,z=m==="off",Z=se.feet.clone();for(let X=0;X<4;X+=1/60){let te=(se.feet.x-H[u])*T+(se.feet.z-ee[u])*w,pe=!z&&te>=-O-.001,fe=te<b+.3;if(Z.copy(se.feet),Be.step(1/60,fe?1:0,0,m!=="stand",pe),Z.distanceTo(se.feet)>1)return-1;if(pe&&se.vel.y>0&&(z=!0),!se.grounded)C=!0;else if(C)break;if(se.feet.y<h.min.y-4)return-1}for(let X=0;X<.5;X+=1/60)Be.step(1/60,0,0,!1);return wt(se.feet.x,se.feet.y,se.feet.z)};{let u=[...ci.entries()].sort((d,m)=>Math.max(...m[1].map(_=>_.m))-Math.max(...d[1].map(_=>_.m)));for(let[,d]of u){let m=ue[d[0].a],_=ue[d[0].b];if(!Jt(m).has(_)){d.sort((v,b)=>b.m-v.m);for(let v of d.slice(0,2)){let b=k[v.b]>k[v.a]+.36;for(let T of b?["stand","run","early"]:["run","off"]){let w=ro(v.a,v.b,T);if(w>=0&&ue[w]!==m&&(Ms(v.a,w,"jump"),s(`jump (${T}) from ${H[v.a]},${k[v.a]},${ee[v.a]} to ${H[w]},${k[w]},${ee[w]}`)),w>=0&&ue[w]===_)break}if(Jt(m).has(_))break}}}}i("jumps");let ke=[],As=1,oo=(u,d,m)=>{for(let _ of ae(u,m,u,m)){let v=a[_];if(u>v.min.x&&u<v.max.x&&d>v.min.y&&d<v.max.y&&m>v.min.z&&m<v.max.z)return!0}return!1};for(let u=0;u<l;u++){let d=a[u];if(!d.seeThrough)for(let m=0;m<3;m++)for(let _ of[-1,1]){let v=new L;if(v.setComponent(m,_),ps(d,v))continue;let b=_>0?d.max.getComponent(m):d.min.getComponent(m);if(b<h.min.getComponent(m)-1e-6||b>h.max.getComponent(m)+1e-6)continue;let[T,w]=m===0?[1,2]:m===1?[0,2]:[0,1],A=d.min.clone().max(h.min),O=d.max.clone().min(h.max),C=O.getComponent(T)-A.getComponent(T),z=O.getComponent(w)-A.getComponent(w);if(C<.3||z<.3)continue;let Z=Math.max(1,Math.round(C/As)),X=Math.max(1,Math.round(z/As)),te=[];for(let pe=0;pe<Z;pe++)for(let fe=0;fe<X;fe++){let _e=new L;if(_e.setComponent(m,b),_e.setComponent(T,A.getComponent(T)+(pe+.5)*C/Z),_e.setComponent(w,A.getComponent(w)+(fe+.5)*z/X),oo(_e.x+v.x*.02,_e.y+v.y*.02,_e.z+v.z*.02))continue;let Ge={point:_e,normal:v.clone(),distance:1,box:u},Se=null;if(m===1)for(let at of[new L(0,-_,-1).normalize(),new L(1,-_,0).normalize()]){let Ke=fn(Ge,at,1.6,[]);Ke&&(!Se||Ke.size>Se.size+1e-6)&&(Se=Ke)}else Se=fn(Ge,v.clone().negate(),1.6,[]);if(!Se||te.some(at=>at.pos.distanceTo(Se.pos)<.3))continue;let ot=m===1?_>0?"floor":"ceil":"wall",We={id:ke.length,box:u,n:v,pos:Se.pos,quat:Se.quat,size:Se.size,type:ot,region:-1,enter:-1};te.push(We),ke.push(We)}}}p.spots=ke.length;for(let u of ke)if(u.type==="floor"){let d=wt(u.pos.x,u.pos.y-.012,u.pos.z,.05);d>=0&&(u.region=ue[d],u.enter=d)}else if(u.type==="wall"){let d=Oe.y*u.size,m=u.pos.y-d;for(let _ of[.3+.2,.3+.45]){let v=it(u.pos.x+u.n.x*_,u.pos.z+u.n.z*_);if(!(v<0)){for(let b of ve[v])k[b]>m-1.5&&k[b]<m+2*d-.4&&k[b]<=m+.05&&(u.region=ue[b],u.enter=b);if(u.enter>=0)break}}}i("spots");let Rs=1.5,Cs=Array.from({length:Me},()=>[]);{let u=new Set;for(let d=0;d<Ne;d++){let m=ue[d]+":"+Math.floor(H[d]/Rs)+","+Math.floor(ee[d]/Rs);u.has(m)||(u.add(m),Cs[ue[d]].push(d))}}let Ps=new Map,ao=(u,d)=>{let m=u*ke.length+d,_=Ps.get(m);if(_!==void 0)return _;let v=pn(),b=ke[d],T=Math.abs(b.n.x)>.5?0:Math.abs(b.n.y)>.5?1:2,w=-1;for(let A of Cs[u]){let O=H[A],C=k[A]+1.62,z=ee[A],Z=b.pos.x-O,X=b.pos.y-C,te=b.pos.z-z;if(Z*b.n.x+X*b.n.y+te*b.n.z>=-.05)continue;let pe=Math.hypot(Z,X,te),fe=W(O,C,z,Z/pe,X/pe,te/pe);if(fe&&fe.box===b.box&&fe.axis===T&&Math.abs(fe.t-pe)<.1){w=A;break}}return Ps.set(m,w),t.seeing=Math.round(((t.seeing??0)+pn()-v)*10)/10,w},Tt=Array.from({length:Me},()=>[]),Et=2.2;for(let u of ke)u.enter<0||(u.type==="wall"?(Tt[u.region].push({spot:u.id,by:"walk into a wall portal",speed:Et,from:u.enter,level:!0}),Tt[u.region].push({spot:u.id,by:"walk into a wall portal",speed:4.2,from:u.enter,level:!0}),Tt[u.region].push({spot:u.id,by:"run into a wall portal",speed:7,from:u.enter,level:!0})):u.type==="floor"&&Tt[u.region].push({spot:u.id,by:"step onto a floor portal",speed:Et,from:u.enter}));{let u=ke.filter(d=>d.type==="floor"&&d.enter>=0);for(let[d,m]of si)for(let _ of u){let v=Oe.x*_.size;if(Math.hypot(H[m]-_.pos.x,ee[m]-_.pos.z)>v||Math.abs(k[m]-(_.pos.y-.012))>.05)continue;let b=k[d]-k[m];Tt[ue[d]].push({spot:_.id,by:`fall ${b.toFixed(1)} m into a floor portal`,speed:Math.sqrt(2*13.5*b),from:d}),Tt[ue[d]].push({spot:_.id,by:`jump and fall ${b.toFixed(1)} m into a floor portal`,speed:Math.sqrt(6.6*6.6+2*13.5*b),from:d});break}}let Is=new Map,lo=u=>{let d=Is.get(u);if(d)return d;d=new Map;for(let m of Jt(u))for(let _ of Tt[m]){let v=_.speed<=Et+1e-6?Et:_.speed<=7+.5?_.speed>=7-1e-6?7:-1:2*Math.floor(_.speed/2);v>0&&!d.has(v+(_.level?"L":""))&&d.set(v+(_.level?"L":""),{..._,speed:v})}return Is.set(u,d),d},co=Be.portals[1],st=Be.portals[0],uo=(u,d)=>{u.pos.copy(d.pos),u.quat.copy(d.quat),u.box=d.box,u.size=u.sizeGoal=d.size,u.scale=1,u.state="locked",u.right.set(1,0,0).applyQuaternion(u.quat),u.up.set(0,1,0).applyQuaternion(u.quat),u.normal.set(0,0,1).applyQuaternion(u.quat)},Ls=(u,d)=>u.distanceTo(se.feet)<1?!1:(p.pushes=(p.pushes??0)+1,g||(g=`coming out of the ${d.type} portal at ${$e(d.pos.x,d.pos.y,d.pos.z).join(",")}, the body was put out of a box from ${$e(u.x,u.y,u.z).join(",")} to ${$e(se.feet.x,se.feet.y,se.feet.z).join(",")} in one frame`),!0),ho=(u,d,m,_,v)=>{p.sims++,Be.reset(),uo(co,u),st.state="locked",st.pos.set(1e4,1e4,1e4),st.quat.identity(),st.box=-1,st.size=1,st.scale=1,st.right.set(1,0,0),st.up.set(0,1,0),st.normal.set(0,0,1),Be.passes=0,se.feet.copy(u.pos).addScaledVector(u.n,.12),se.feet.y=Ns(u,m),se.feet.y<h.min.y&&Math.abs(u.n.y)<.5&&(se.feet.y=h.min.y),se.vel.copy(u.n).multiplyScalar(Math.max(d,Et)),se.grounded=!1,se.yaw=_?St({x:0,z:0},_):Math.abs(u.n.y)<.5?St({x:0,z:0},{x:u.n.x,z:u.n.z}):0;let b=0,T=se.feet.clone();for(let w=0;w<4;w+=1/60){let A=_&&se.vel.y<v*d;if(T.copy(se.feet),Be.step(1/60,A?1:0,0,!!A),Be.passes>0||Ls(T,u))return-1;if(!se.grounded)b++;else if(b>2||w>.25)break;if(se.feet.y<h.min.y-4)return-1}for(let w=0;w<.3;w+=1/60)if(T.copy(se.feet),Be.step(1/60,0,0,!1),Be.passes>0||Ls(T,u))return-1;return wt(se.feet.x,se.feet.y,se.feet.z)},Ns=(u,d)=>d&&u.type==="wall"&&u.enter>=0&&Math.abs(k[u.enter]-(u.pos.y-Oe.y*u.size))<.2?k[u.enter]+.001:u.pos.y+u.n.y*.12-1.75/2,fo=(u,d,m)=>{let _=Math.abs(u.n.y)<.5?.3+.02:0,v=u.pos.x+u.n.x*_,b=u.pos.z+u.n.z*_,T=Ns(u,m),w=Math.max(d,Et),A=u.n.x*w,O=u.n.z*w,C=u.n.y*w,z=1/30;for(let Z=0;Z<4;Z+=z){C-=13.5*z;let X=T+C*z,te=it(v+A*z,b+O*z);if(te<0)return-1;let pe=!1;for(let _e of ve[te])k[_e]<=Math.max(T,X)+.36&&Dt[_e]>=Math.min(T,X)+1.75-.05&&(pe=!0);if(pe)v+=A*z,b+=O*z;else if(A=O=0,te=it(v,b),te<0)return-1;let fe=-1;for(let _e of ve[te])k[_e]<=T+.01&&(fe<0||k[_e]>k[fe])&&(fe=_e);if(T=X,fe>=0&&T<=k[fe])return fe}return-1},Ds=new Map,ui=(u,d,m,_,v)=>{let b=u.id+"@"+d+(m?"L":"")+(_?`>${_.x.toFixed(1)},${_.z.toFixed(1)}@${v}`:""),T=Ds.get(b);if(T===void 0){Ds.set(b,T=ho(u,d,m,_,v));let w="sim_"+u.type+(_?"_steer":"");p[w]=(p[w]??0)+1}return T},Us=[],Fs=[];for(let u=0;u<Me;u++){let d=[1/0,-1/0,1/0,-1/0,1/0,-1/0],m=[];for(let _ of Ut[u]){d[0]=Math.min(d[0],k[_]),d[1]=Math.max(d[1],k[_]),d[2]=Math.min(d[2],H[_]),d[3]=Math.max(d[3],H[_]),d[4]=Math.min(d[4],ee[_]),d[5]=Math.max(d[5],ee[_]);let v=nt[_];Math.floor(v/K)%2+v%K%2===0&&m.push(_)}m.length||m.push(Ut[u][0]),Us.push(d),Fs.push(m)}let Os=new Map,Bs=(u,d)=>{let m=u.id+"@"+d,_=Os.get(m);if(_)return _;let v=d*d/(2*13.5),b=Ts(2*d/13.5)+2*.3+.3,T=u.pos.y,w=new Map;for(let A=0;A<Me;A++){let O=Us[A];if(!(O[1]<=T+.36||O[0]>T+v+.36)&&!(u.pos.x<O[2]-b||u.pos.x>O[3]+b||u.pos.z<O[4]-b||u.pos.z>O[5]+b))for(let C of Fs[A]){if(k[C]<=T+.36||k[C]>T+v+.36)continue;let z=Math.hypot(H[C]-u.pos.x,ee[C]-u.pos.z);if(z>b)continue;let Z=k[C]-.36-T,X=(d+Math.sqrt(Math.max(0,d*d-2*13.5*Z)))/13.5;if(z>Ts(X)+2*.3+.3)continue;let te=w.get(A);(!te||z<te[1])&&w.set(A,[C,z])}}return _=[...w.entries()].map(([A,[O]])=>[A,O]),Os.set(m,_),_},ks=new Map,po=(u,d,m)=>{let _=u.id+"@"+d+(m?"L":""),v=ks.get(_);return v===void 0&&ks.set(_,v=fo(u,d,m)),v},mo=(u,d,m,_)=>{if(u.type==="floor")return Bs(u,d).some(([b])=>!_.has(b));let v=po(u,d,m&&u.type==="wall");return v<0||!_.has(ue[v])},go=(u,d,m,_)=>{m=m&&u.type==="wall";let v=new Map,b=T=>{T>=0&&!_.has(ue[T])&&!v.has(ue[T])&&v.set(ue[T],T)};if(u.type==="floor"){let T=Bs(u,d).filter(([w])=>!_.has(w));if(!T.length)return v;b(ui(u,d,m,null,0));for(let[w,A]of T){if(v.has(w))continue;let O={x:H[A]-u.pos.x,z:ee[A]-u.pos.z};for(let C of[1,.4])if(b(ui(u,d,m,O,C)),v.has(w))break}}else b(ui(u,d,m,null,0));return v},zs=r.level,Ft=o.start.feet,Fe=wt(Ft[0],Ft[1],Ft[2],.3);if(Fe<0){let u=it(Ft[0],Ft[2]);if(u>=0)for(let d of ve[u])k[d]<=Ft[1]+.36&&(Fe<0||k[d]>k[Fe])&&(Fe=d)}Fe<0&&f.push("The start has no floor under it.");let yn=ti(zs),rt=[];if(yn){for(let u=0;u<Ne;u++)_s(yn,H[u],k[u],ee[u])&&rt.push(u);rt.length||f.push("The exit has no floor a body can stand on just through it.")}else f.push("The level names no exit (a link's `top`, or spots.exit).");let hi=new Set(rt.map(u=>ue[u]));i("setup");let Ze=new Array(Me).fill(1/0),jt=new Array(Me).fill(null),Qt=[],xo=gu(zs,l),At=[];{let u=new Map;for(let d=0;d<Me;d++){let m=new Map,_=new Map;for(let b of Ut[d]){let T=Rt(mn[b]);m.set(T,(m.get(T)??0)+1);let w=+k[b].toFixed(2);_.set(w,(_.get(w)??0)+1)}let v=b=>[...b.entries()].sort((T,w)=>w[1]-T[1])[0][0];At[d]=`${v(m)} ${v(_)} m`,u.set(At[d],(u.get(At[d])??0)+1)}for(let d=0;d<Me;d++)(u.get(At[d])??0)>1&&(At[d]+=" #"+d)}let bn=u=>At[u];function Rt(u){return xo[u]??"box-"+u}let fi=new Map,di=new Set,pi=(u,d,m)=>{let _=fi.get(u)??[];fi.set(u,_);let v=Jt(u),b=new Set(v);for(let C=0;C<Me;C++)d(C)&&b.add(C);for(let C of _)C.kind==="portal"&&b.add(ue[C.land]);let T=lo(u),w=0;for(let C of T.values())w=Math.max(w,C.speed);let A=new Map,O=new Set(_.map(C=>C.kind==="portal"?ue[C.land]+":"+Rt(ke[C.spot].box):""));for(let C of ke){let z=C.id,Z=-2;for(let X of T.values()){let te=X.speed;if(X.spot===z||C.type==="floor"&&te!==w&&te!==7&&te!==Et||!mo(C,te,!!X.level,m?v:b))continue;let pe=Rt(C.box)+"@"+C.type+"@"+Math.floor(C.pos.y/3);if((A.get(pe)??0)>=6)continue;if(Z===-2&&(Z=ao(u,z)),Z<0)break;let fe=go(C,te,!!X.level,m?v:b);fe.size||A.set(pe,(A.get(pe)??0)+1);for(let[_e,Ge]of fe){let Se=_e+":"+Rt(C.box);O.has(Se)||(O.add(Se),m||b.add(_e),_.push({kind:"portal",X:u,spot:z,eye:Z,way:X,land:Ge}),Qt.push({from:bn(u),to:bn(_e),exitPiece:Rt(C.box),exitFace:(C.n.x>.5?"+x":C.n.x<-.5?"-x":C.n.y>.5?"+y":C.n.y<-.5?"-y":C.n.z>.5?"+z":"-z")+" "+C.type,by:X.by,speed:+te.toFixed(1),exit:$e(C.pos.x,C.pos.y,C.pos.z),land:$e(H[Ge],k[Ge],ee[Ge]),fromRegion:u,toRegion:_e}))}}}return m&&di.add(u),_};if(Fe>=0){let u=ue[Fe];Ze[u]=0;let d=[u],m=0,_=[],v=0,b=new Uint8Array(Me);for(;;){for(;m<d.length;){let T=d[m++];if(!b[T]){b[T]=1;for(let[w,A]of Zt[T])Ze[w]>v&&(Ze[w]=v,jt[w]={...A,from:T},d.push(w));for(let w of pi(T,A=>Ze[A]<=v+1,T===u)){if(w.kind!=="portal")continue;let A=ue[w.land];Ze[A]>v+1&&(Ze[A]=v+1,jt[A]={...w,from:T},_.push(A))}}}if(!_.length)break;v++,d.length=0,m=0;for(let T of _)!b[T]&&Ze[T]===v&&d.push(T);_=[]}}i("search");let dt=u=>Ze[u]<1/0,Je=-1;for(let u of hi)dt(u)&&(Je<0||Ze[u]<Ze[Je])&&(Je=u);let vn=Je>=0?Ze[Je]:null,Ot=new Uint8Array(Me),_o=()=>{Ot.fill(0);let u=Array.from({length:Me},()=>[]);for(let m=0;m<Me;m++)if(dt(m)){for(let _ of Zt[m].keys())u[_].push(m);for(let _ of fi.get(m)??[])_.kind==="portal"&&u[ue[_.land]].push(m)}let d=[...hi].filter(dt);for(let m of d)Ot[m]=1;for(;d.length;){let m=d.pop();for(let _ of u[m])Ot[_]||(Ot[_]=1,d.push(_))}};if(Je>=0)for(let u=0;u<Me;u++){_o();let d=!1;for(let m=0;m<Me;m++)dt(m)&&!Ot[m]&&!di.has(m)&&(pi(m,()=>!1,!0),d=!0);if(!d)break}i("soft-locks");let yo=u=>{let d=Ut[u],m=1/0,_=1/0,v=-1/0,b=-1/0,T=0;for(let A of d)m=Math.min(m,H[A]),v=Math.max(v,H[A]),_=Math.min(_,ee[A]),b=Math.max(b,ee[A]),T+=k[A];let w=d[Math.floor(d.length/2)];return{id:u,cells:d.length,y:+(T/d.length).toFixed(2),at:$e(H[w],k[w],ee[w]),min:$e(m,0,_),max:$e(v,0,b),piece:At[u],outside:d.every(vs)}},Vs=[],Hs=[],mi=[],gi=[],Gs=0,Ws=0,bo=Math.ceil(.25/(c*c));for(let u=0;u<Me;u++){let d=dt(u)&&(Je<0||Ot[u])?null:yo(u);if(!d)continue;if(d.outside){Gs++;continue}if(d.cells<bo){Ws++;continue}let m=dt(u)?Hs:Vs;for(let _ of Ut[u])vs(_)||m.push(+H[_].toFixed(2),+ee[_].toFixed(2),+k[_].toFixed(2));(dt(u)?gi:mi).push(d)}mi.sort((u,d)=>d.cells-u.cells),gi.sort((u,d)=>d.cells-u.cells);let Bt=[];if(Je>=0&&Fe>=0){let u=[];for(let b=Je;jt[b];b=jt[b].from)u.unshift(jt[b]);let d=Fe,m=b=>$e(H[b],k[b],ee[b]),_=(b,T)=>{let w=ue[b],A=new Map([[b,-1]]),O=[b],C=-1;for(let Z=0;Z<O.length;Z++){let X=O[Z];if(T(X)){C=X;break}let te=nt[X],pe=Math.floor(te/K),fe=te%K;for(let[_e,Ge]of ri){let Se=pe+_e,ot=fe+Ge;if(!(Se<0||ot<0||Se>=$||ot>=K))for(let We of ve[Se*K+ot])ue[We]===w&&!A.has(We)&&Math.abs(k[We]-k[X])<=.36+.001&&(A.set(We,X),O.push(We))}}if(C<0)return{end:b,path:[m(b)]};let z=[];for(let Z=C;Z>=0;Z=A.get(Z))z.unshift(m(Z));return{end:C,path:z.filter((Z,X)=>X%4===0||X===z.length-1)}};for(let b of u)if(b.kind==="portal"){let T=ke[b.spot],w=b.way,A=ke[w.spot],O=_(d,Z=>Z===b.eye);O.path.length>1&&Bt.push({kind:"walk",path:O.path});let C=Z=>$e(Z.x,Z.y,Z.z),z=w.from;Bt.push({kind:"portal",eye:m(b.eye),exit:{pos:C(T.pos),normal:C(T.n),size:+T.size.toFixed(2),piece:Rt(T.box)},enter:{pos:C(A.pos),normal:C(A.n),size:+A.size.toFixed(2),piece:Rt(A.box),by:w.by,eye:m(z)},speed:+w.speed.toFixed(1),to:m(b.land),path:[m(z),C(A.pos),C(T.pos),m(b.land)]}),d=b.land}else{let T=_(d,w=>w===b.a);T.path.length>1&&Bt.push({kind:"walk",path:T.path}),Bt.push({kind:b.kind,from:m(b.a),to:m(b.b)}),d=b.b}let v=_(d,b=>hi.has(ue[b])&&rt.includes(b));v.path.length>1&&Bt.push({kind:"walk",path:v.path})}let xi=[];for(let u of r.probes??[]){let d=wt(u.at[0],u.at[1],u.at[2],.3);if(d<0){xi.push({name:u.name,region:null,free:[],moves:[]});continue}let m=ue[d],_=Qt.length;di.has(m)||pi(m,()=>!1,!0);let v=Qt.slice(_).concat(Qt.slice(0,_).filter(b=>b.fromRegion===m));xi.push({name:u.name,region:bn(m),free:[...Jt(m)].filter(b=>b!==m).map(bn),moves:v})}let Xs=vn===0;Fe>=0&&yn&&Je<0&&f.push("The exit can't be reached from the start."),Xs&&f.push("The exit is reachable without a portal."),g&&f.push(`Possible movement glitch (${p.pushes} time(s)): ${g}. Not counted as a way anywhere.`),i("answer"),s(`solver: ${Ne} cells, ${Me} regions, ${ke.length} portal spots, ${p.sims} sims, ${p.rays} rays`);let vo=rt.length?$e(H[rt[0]],k[rt[0]],ee[rt[0]]):null;return{version:pu,ms:Math.round(pn()-e),stats:p,start:Fe>=0?$e(H[Fe],k[Fe],ee[Fe]):null,exit:{found:!!yn&&rt.length>0,at:vo,reachable:Je>=0,pairs:vn,shots:vn===null?null:vn*2,zeroPortal:Xs},route:Bt,unreachable:Vs,softlock:Hs,regions:{unreachable:mi,softlock:gi,outside:Gs,specks:Ws},moves:Qt.filter(u=>dt(u.fromRegion)),warnings:f,cell:c,probes:xi}}function gu(r,e){try{let t=un(r,It).owner;return t.length===e?t:[]}catch{return[]}}var ni=null,bs=!1,eo=r=>self.postMessage(r);function to(){if(bs||!ni)return;bs=!0;let{id:r,level:e}=ni;ni=null;let t=performance.now();try{let n=Nr(e);if(n)throw new Error(n);let i=qn(e,It),s=Qr({level:e,room:i}),o=Kr(e,i).map(({trace:a,...l})=>l);eo({id:r,rev:ys(e),result:s,checks:o,ms:Math.round(performance.now()-t)})}catch(n){eo({id:r,rev:"",result:null,checks:[],error:String(n?.message??n),ms:Math.round(performance.now()-t)})}bs=!1,setTimeout(to,0)}self.addEventListener("message",r=>{ni=r.data,setTimeout(to,0)});
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
