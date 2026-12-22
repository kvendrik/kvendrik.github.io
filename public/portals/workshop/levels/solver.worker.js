var Cr=1;var Pr=3;var Bi=0,zi=1,Vi=2,Hi=3,Gi=4,Wi=5,Xi=6,qi=7,Ir=0,Lr=1,kr=2;var os=1,as=2,ls=3,cs=4,us=5,hs=6,ds=7;var fs=300;var Nr=302;var $i=1e3,ln=1001,Yi=1002;var Dr=1006;var Fr=1008;var Ur=1009;var Or=1023;var un=2300,zn=2301,Un=2302,ji=2303,Ji=2400,Ki=2401,Zi=2402;var ps="",Ye="srgb",Qi="srgb-linear",es="linear",On="srgb";var cn=2e3,ts=2001;function aa(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function ns(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var mr={},Vn=null;function Br(s){let e=s[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=s[1];t&&t.isStackTrace?s[0]+=" "+t.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function De(...s){s=Br(s);let e="THREE."+s.shift();if(Vn)Vn("warn",e,...s);else{let t=s[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...s)}}function Ae(...s){s=Br(s);let e="THREE."+s.shift();if(Vn)Vn("error",e,...s);else{let t=s[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...s)}}function Bn(...s){let e=s.join(" ");e in mr||(mr[e]=!0,De(...s))}var la={[Bi]:Bi,[Vi]:Xi,[Gi]:Gi,[Hi]:Wi,[zi]:zi,[Xi]:Vi,[qi]:qi,[Wi]:Hi},hn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let i=n[e];if(i!==void 0){let r=i.indexOf(t);r!==-1&&i.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,e);e.target=null}}},ke=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Th=Math.PI/180,ca=180/Math.PI;function ms(){let s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(ke[s&255]+ke[s>>8&255]+ke[s>>16&255]+ke[s>>24&255]+"-"+ke[e&255]+ke[e>>8&255]+"-"+ke[e>>16&15|64]+ke[e>>24&255]+"-"+ke[t&63|128]+ke[t>>8&255]+"-"+ke[t>>16&255]+ke[t>>24&255]+ke[n&255]+ke[n>>8&255]+ke[n>>16&255]+ke[n>>24&255]).toLowerCase()}function se(s,e,t){return Math.max(e,Math.min(t,s))}function ua(s,e){return(s%e+e)%e}function Li(s,e,t){return(1-t)*s+t*e}var He=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=se(this.x,e.x,t.x),this.y=se(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=se(this.x,e,t),this.y=se(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(se(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(se(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),i=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*i+e.x,this.y=r*i+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},je=class{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,r,o,a){let l=n[i+0],c=n[i+1],h=n[i+2],d=n[i+3],p=r[o+0],m=r[o+1],g=r[o+2],_=r[o+3];if(d!==_||l!==p||c!==m||h!==g){let S=l*p+c*m+h*g+d*_;S<0&&(p=-p,m=-m,g=-g,_=-_,S=-S);let E=1-a;if(S<.9995){let k=Math.acos(S),V=Math.sin(k);E=Math.sin(E*k)/V,a=Math.sin(a*k)/V,l=l*E+p*a,c=c*E+m*a,h=h*E+g*a,d=d*E+_*a}else{l=l*E+p*a,c=c*E+m*a,h=h*E+g*a,d=d*E+_*a;let k=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=k,c*=k,h*=k,d*=k}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,i,r,o){let a=n[i],l=n[i+1],c=n[i+2],h=n[i+3],d=r[o],p=r[o+1],m=r[o+2],g=r[o+3];return e[t]=a*g+h*d+l*m-c*p,e[t+1]=l*g+h*p+c*d-a*m,e[t+2]=c*g+h*m+a*p-l*d,e[t+3]=h*g-a*d-l*p-c*m,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,i=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),h=a(i/2),d=a(r/2),p=l(n/2),m=l(i/2),g=l(r/2);switch(o){case"XYZ":this._x=p*h*d+c*m*g,this._y=c*m*d-p*h*g,this._z=c*h*g+p*m*d,this._w=c*h*d-p*m*g;break;case"YXZ":this._x=p*h*d+c*m*g,this._y=c*m*d-p*h*g,this._z=c*h*g-p*m*d,this._w=c*h*d+p*m*g;break;case"ZXY":this._x=p*h*d-c*m*g,this._y=c*m*d+p*h*g,this._z=c*h*g+p*m*d,this._w=c*h*d-p*m*g;break;case"ZYX":this._x=p*h*d-c*m*g,this._y=c*m*d+p*h*g,this._z=c*h*g-p*m*d,this._w=c*h*d+p*m*g;break;case"YZX":this._x=p*h*d+c*m*g,this._y=c*m*d+p*h*g,this._z=c*h*g-p*m*d,this._w=c*h*d-p*m*g;break;case"XZY":this._x=p*h*d-c*m*g,this._y=c*m*d-p*h*g,this._z=c*h*g+p*m*d,this._w=c*h*d+p*m*g;break;default:De("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],i=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],h=t[6],d=t[10],p=n+a+d;if(p>0){let m=.5/Math.sqrt(p+1);this._w=.25/m,this._x=(h-l)*m,this._y=(r-c)*m,this._z=(o-i)*m}else if(n>a&&n>d){let m=2*Math.sqrt(1+n-a-d);this._w=(h-l)/m,this._x=.25*m,this._y=(i+o)/m,this._z=(r+c)/m}else if(a>d){let m=2*Math.sqrt(1+a-n-d);this._w=(r-c)/m,this._x=(i+o)/m,this._y=.25*m,this._z=(l+h)/m}else{let m=2*Math.sqrt(1+d-n-a);this._w=(o-i)/m,this._x=(r+c)/m,this._y=(l+h)/m,this._z=.25*m}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(se(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,i=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+o*a+i*c-r*l,this._y=i*h+o*l+r*a-n*c,this._z=r*h+o*c+n*l-i*a,this._w=o*h-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,i=e._y,r=e._z,o=e._w,a=this.dot(e);a<0&&(n=-n,i=-i,r=-r,o=-o,a=-a);let l=1-t;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+r*t,this._w=this._w*l+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},L=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(gr.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(gr.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*i,this.y=r[1]*t+r[4]*n+r[7]*i,this.z=r[2]*t+r[5]*n+r[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,i=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*i-a*n),h=2*(a*t-r*i),d=2*(r*n-o*t);return this.x=t+l*c+o*d-a*h,this.y=n+l*h+a*c-r*d,this.z=i+l*d+r*h-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*i,this.y=r[1]*t+r[5]*n+r[9]*i,this.z=r[2]*t+r[6]*n+r[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=se(this.x,e.x,t.x),this.y=se(this.y,e.y,t.y),this.z=se(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=se(this.x,e,t),this.y=se(this.y,e,t),this.z=se(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(se(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,i=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ki.copy(this).projectOnVector(e),this.sub(ki)}reflect(e){return this.sub(ki.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(se(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ki=new L,gr=new je,J=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,i,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c)}set(e,t,n,i,r,o,a,l,c){let h=this.elements;return h[0]=e,h[1]=i,h[2]=a,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],h=n[4],d=n[7],p=n[2],m=n[5],g=n[8],_=i[0],S=i[3],E=i[6],k=i[1],V=i[4],P=i[7],M=i[2],D=i[5],F=i[8];return r[0]=o*_+a*k+l*M,r[3]=o*S+a*V+l*D,r[6]=o*E+a*P+l*F,r[1]=c*_+h*k+d*M,r[4]=c*S+h*V+d*D,r[7]=c*E+h*P+d*F,r[2]=p*_+m*k+g*M,r[5]=p*S+m*V+g*D,r[8]=p*E+m*P+g*F,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8];return t*o*h-t*a*c-n*r*h+n*a*l+i*r*c-i*o*l}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],d=h*o-a*c,p=a*l-h*r,m=c*r-o*l,g=t*d+n*p+i*m;if(g===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/g;return e[0]=d*_,e[1]=(i*c-h*n)*_,e[2]=(a*n-i*o)*_,e[3]=p*_,e[4]=(h*t-i*l)*_,e[5]=(i*r-a*t)*_,e[6]=m*_,e[7]=(n*l-c*t)*_,e[8]=(o*t-n*r)*_,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-i*c,i*l,-i*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return Bn("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ni.makeScale(e,t)),this}rotate(e){return Bn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ni.makeRotation(-e)),this}translate(e,t){return Bn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ni.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Ni=new J,xr=new J().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),yr=new J().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ha(){let s={enabled:!0,workingColorSpace:Qi,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===On&&(i.r=ht(i.r),i.g=ht(i.g),i.b=ht(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===On&&(i.r=$t(i.r),i.g=$t(i.g),i.b=$t(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===ps?es:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Qi]:{primaries:e,whitePoint:n,transfer:es,toXYZ:xr,fromXYZ:yr,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Ye},outputColorSpaceConfig:{drawingBufferColorSpace:Ye}},[Ye]:{primaries:e,whitePoint:n,transfer:On,toXYZ:xr,fromXYZ:yr,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Ye}}}),s}var $e=ha();function ht(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function $t(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Ht,Hn=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ht===void 0&&(Ht=ns("canvas")),Ht.width=e.width,Ht.height=e.height;let i=Ht.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=Ht}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=ns("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let i=n.getImageData(0,0,e.width,e.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=ht(r[o]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ht(t[n]/255)*255):t[n]=ht(t[n]);return{data:t,width:e.width,height:e.height}}else return De("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},da=0,Gn=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:da++}),this.uuid=ms(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(Di(i[o].image)):r.push(Di(i[o]))}else r=Di(i);n.url=r}return t||(e.images[this.uuid]=n),n}};function Di(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Hn.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(De("Texture: Unable to serialize Texture."),{})}var fa=0,Fi=new L,Yt=class s extends hn{constructor(e=s.DEFAULT_IMAGE,t=s.DEFAULT_MAPPING,n=ln,i=ln,r=Dr,o=Fr,a=Or,l=Ur,c=s.DEFAULT_ANISOTROPY,h=ps){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:fa++}),this.uuid=ms(),this.name="",this.source=new Gn(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new He(0,0),this.repeat=new He(1,1),this.center=new He(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new J,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Fi).x}get height(){return this.source.getSize(Fi).y}get depth(){return this.source.getSize(Fi).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){De(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let i=this[t];if(i===void 0){De(`Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==fs)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case $i:e.x=e.x-Math.floor(e.x);break;case ln:e.x=e.x<0?0:1;break;case Yi:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case $i:e.y=e.y-Math.floor(e.y);break;case ln:e.y=e.y<0?0:1;break;case Yi:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Yt.DEFAULT_IMAGE=null;Yt.DEFAULT_MAPPING=fs;Yt.DEFAULT_ANISOTROPY=1;var is=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,i=1){this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*i+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,r,l=e.elements,c=l[0],h=l[4],d=l[8],p=l[1],m=l[5],g=l[9],_=l[2],S=l[6],E=l[10];if(Math.abs(h-p)<.01&&Math.abs(d-_)<.01&&Math.abs(g-S)<.01){if(Math.abs(h+p)<.1&&Math.abs(d+_)<.1&&Math.abs(g+S)<.1&&Math.abs(c+m+E-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let V=(c+1)/2,P=(m+1)/2,M=(E+1)/2,D=(h+p)/4,F=(d+_)/4,$=(g+S)/4;return V>P&&V>M?V<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(V),i=D/n,r=F/n):P>M?P<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(P),n=D/i,r=$/i):M<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(M),n=F/r,i=$/r),this.set(n,i,r,t),this}let k=Math.sqrt((S-g)*(S-g)+(d-_)*(d-_)+(p-h)*(p-h));return Math.abs(k)<.001&&(k=1),this.x=(S-g)/k,this.y=(d-_)/k,this.z=(p-h)/k,this.w=Math.acos((c+m+E-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=se(this.x,e.x,t.x),this.y=se(this.y,e.y,t.y),this.z=se(this.z,e.z,t.z),this.w=se(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=se(this.x,e,t),this.y=se(this.y,e,t),this.z=se(this.z,e,t),this.w=se(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(se(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Re=class s{static{this.prototype.isMatrix4=!0}constructor(e,t,n,i,r,o,a,l,c,h,d,p,m,g,_,S){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c,h,d,p,m,g,_,S)}set(e,t,n,i,r,o,a,l,c,h,d,p,m,g,_,S){let E=this.elements;return E[0]=e,E[4]=t,E[8]=n,E[12]=i,E[1]=r,E[5]=o,E[9]=a,E[13]=l,E[2]=c,E[6]=h,E[10]=d,E[14]=p,E[3]=m,E[7]=g,E[11]=_,E[15]=S,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,i=1/Gt.setFromMatrixColumn(e,0).length(),r=1/Gt.setFromMatrixColumn(e,1).length(),o=1/Gt.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,i=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){let p=o*h,m=o*d,g=a*h,_=a*d;t[0]=l*h,t[4]=-l*d,t[8]=c,t[1]=m+g*c,t[5]=p-_*c,t[9]=-a*l,t[2]=_-p*c,t[6]=g+m*c,t[10]=o*l}else if(e.order==="YXZ"){let p=l*h,m=l*d,g=c*h,_=c*d;t[0]=p+_*a,t[4]=g*a-m,t[8]=o*c,t[1]=o*d,t[5]=o*h,t[9]=-a,t[2]=m*a-g,t[6]=_+p*a,t[10]=o*l}else if(e.order==="ZXY"){let p=l*h,m=l*d,g=c*h,_=c*d;t[0]=p-_*a,t[4]=-o*d,t[8]=g+m*a,t[1]=m+g*a,t[5]=o*h,t[9]=_-p*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){let p=o*h,m=o*d,g=a*h,_=a*d;t[0]=l*h,t[4]=g*c-m,t[8]=p*c+_,t[1]=l*d,t[5]=_*c+p,t[9]=m*c-g,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){let p=o*l,m=o*c,g=a*l,_=a*c;t[0]=l*h,t[4]=_-p*d,t[8]=g*d+m,t[1]=d,t[5]=o*h,t[9]=-a*h,t[2]=-c*h,t[6]=m*d+g,t[10]=p-_*d}else if(e.order==="XZY"){let p=o*l,m=o*c,g=a*l,_=a*c;t[0]=l*h,t[4]=-d,t[8]=c*h,t[1]=p*d+_,t[5]=o*h,t[9]=m*d-g,t[2]=g*d-m,t[6]=a*h,t[10]=_*d+p}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(pa,e,ma)}lookAt(e,t,n){let i=this.elements;return Ve.subVectors(e,t),Ve.lengthSq()===0&&(Ve.z=1),Ve.normalize(),xt.crossVectors(n,Ve),xt.lengthSq()===0&&(Math.abs(n.z)===1?Ve.x+=1e-4:Ve.z+=1e-4,Ve.normalize(),xt.crossVectors(n,Ve)),xt.normalize(),kn.crossVectors(Ve,xt),i[0]=xt.x,i[4]=kn.x,i[8]=Ve.x,i[1]=xt.y,i[5]=kn.y,i[9]=Ve.y,i[2]=xt.z,i[6]=kn.z,i[10]=Ve.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],h=n[1],d=n[5],p=n[9],m=n[13],g=n[2],_=n[6],S=n[10],E=n[14],k=n[3],V=n[7],P=n[11],M=n[15],D=i[0],F=i[4],$=i[8],Q=i[12],oe=i[1],ae=i[5],ue=i[9],pe=i[13],Me=i[2],N=i[6],X=i[10],W=i[14],ce=i[3],H=i[7],le=i[11],K=i[15];return r[0]=o*D+a*oe+l*Me+c*ce,r[4]=o*F+a*ae+l*N+c*H,r[8]=o*$+a*ue+l*X+c*le,r[12]=o*Q+a*pe+l*W+c*K,r[1]=h*D+d*oe+p*Me+m*ce,r[5]=h*F+d*ae+p*N+m*H,r[9]=h*$+d*ue+p*X+m*le,r[13]=h*Q+d*pe+p*W+m*K,r[2]=g*D+_*oe+S*Me+E*ce,r[6]=g*F+_*ae+S*N+E*H,r[10]=g*$+_*ue+S*X+E*le,r[14]=g*Q+_*pe+S*W+E*K,r[3]=k*D+V*oe+P*Me+M*ce,r[7]=k*F+V*ae+P*N+M*H,r[11]=k*$+V*ue+P*X+M*le,r[15]=k*Q+V*pe+P*W+M*K,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],i=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],h=e[2],d=e[6],p=e[10],m=e[14],g=e[3],_=e[7],S=e[11],E=e[15],k=l*m-c*p,V=a*m-c*d,P=a*p-l*d,M=o*m-c*h,D=o*p-l*h,F=o*d-a*h;return t*(_*k-S*V+E*P)-n*(g*k-S*M+E*D)+i*(g*V-_*M+E*F)-r*(g*P-_*D+S*F)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],i=e[8],r=e[1],o=e[5],a=e[9],l=e[2],c=e[6],h=e[10];return t*(o*h-a*c)-n*(r*h-a*l)+i*(r*c-o*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],h=e[8],d=e[9],p=e[10],m=e[11],g=e[12],_=e[13],S=e[14],E=e[15],k=t*a-n*o,V=t*l-i*o,P=t*c-r*o,M=n*l-i*a,D=n*c-r*a,F=i*c-r*l,$=h*_-d*g,Q=h*S-p*g,oe=h*E-m*g,ae=d*S-p*_,ue=d*E-m*_,pe=p*E-m*S,Me=k*pe-V*ue+P*ae+M*oe-D*Q+F*$;if(Me===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let N=1/Me;return e[0]=(a*pe-l*ue+c*ae)*N,e[1]=(i*ue-n*pe-r*ae)*N,e[2]=(_*F-S*D+E*M)*N,e[3]=(p*D-d*F-m*M)*N,e[4]=(l*oe-o*pe-c*Q)*N,e[5]=(t*pe-i*oe+r*Q)*N,e[6]=(S*P-g*F-E*V)*N,e[7]=(h*F-p*P+m*V)*N,e[8]=(o*ue-a*oe+c*$)*N,e[9]=(n*oe-t*ue-r*$)*N,e[10]=(g*D-_*P+E*k)*N,e[11]=(d*P-h*D-m*k)*N,e[12]=(a*Q-o*ae-l*$)*N,e[13]=(t*ae-n*Q+i*$)*N,e[14]=(_*V-g*M-S*k)*N,e[15]=(h*M-d*V+p*k)*N,this}scale(e){let t=this.elements,n=e.x,i=e.y,r=e.z;return t[0]*=n,t[4]*=i,t[8]*=r,t[1]*=n,t[5]*=i,t[9]*=r,t[2]*=n,t[6]*=i,t[10]*=r,t[3]*=n,t[7]*=i,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),i=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,h=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,h*a+n,h*l-i*o,0,c*l-i*a,h*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,r,o){return this.set(1,n,r,0,e,1,o,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){let i=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,h=o+o,d=a+a,p=r*c,m=r*h,g=r*d,_=o*h,S=o*d,E=a*d,k=l*c,V=l*h,P=l*d,M=n.x,D=n.y,F=n.z;return i[0]=(1-(_+E))*M,i[1]=(m+P)*M,i[2]=(g-V)*M,i[3]=0,i[4]=(m-P)*D,i[5]=(1-(p+E))*D,i[6]=(S+k)*D,i[7]=0,i[8]=(g+V)*F,i[9]=(S-k)*F,i[10]=(1-(p+_))*F,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){let i=this.elements;e.x=i[12],e.y=i[13],e.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Gt.set(i[0],i[1],i[2]).length(),a=Gt.set(i[4],i[5],i[6]).length(),l=Gt.set(i[8],i[9],i[10]).length();r<0&&(o=-o),tt.copy(this);let c=1/o,h=1/a,d=1/l;return tt.elements[0]*=c,tt.elements[1]*=c,tt.elements[2]*=c,tt.elements[4]*=h,tt.elements[5]*=h,tt.elements[6]*=h,tt.elements[8]*=d,tt.elements[9]*=d,tt.elements[10]*=d,t.setFromRotationMatrix(tt),n.x=o,n.y=a,n.z=l,this}makePerspective(e,t,n,i,r,o,a=cn,l=!1){let c=this.elements,h=2*r/(t-e),d=2*r/(n-i),p=(t+e)/(t-e),m=(n+i)/(n-i),g,_;if(l)g=r/(o-r),_=o*r/(o-r);else if(a===cn)g=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===ts)g=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=p,c[12]=0,c[1]=0,c[5]=d,c[9]=m,c[13]=0,c[2]=0,c[6]=0,c[10]=g,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,i,r,o,a=cn,l=!1){let c=this.elements,h=2/(t-e),d=2/(n-i),p=-(t+e)/(t-e),m=-(n+i)/(n-i),g,_;if(l)g=1/(o-r),_=o/(o-r);else if(a===cn)g=-2/(o-r),_=-(o+r)/(o-r);else if(a===ts)g=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=p,c[1]=0,c[5]=d,c[9]=0,c[13]=m,c[2]=0,c[6]=0,c[10]=g,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Gt=new L,tt=new Re,pa=new L(0,0,0),ma=new L(1,1,1),xt=new L,kn=new L,Ve=new L,_r=new Re,br=new je,dn=class s{constructor(e=0,t=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let i=e.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],h=i[9],d=i[2],p=i[6],m=i[10];switch(t){case"XYZ":this._y=Math.asin(se(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,m),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(p,c),this._z=0);break;case"YXZ":this._x=Math.asin(-se(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,m),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(se(p,-1,1)),Math.abs(p)<.9999999?(this._y=Math.atan2(-d,m),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-se(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(p,m),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(se(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,m));break;case"XZY":this._z=Math.asin(-se(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(p,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,m),this._y=0);break;default:De("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return _r.makeRotationFromQuaternion(e),this.setFromRotationMatrix(_r,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return br.setFromEuler(this),this.setFromQuaternion(br,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};dn.DEFAULT_ORDER="XYZ";var Wn=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},ga=0,vr=new L,Wt=new je,ut=new Re,Nn=new L,an=new L,xa=new L,ya=new je,Mr=new L(1,0,0),Sr=new L(0,1,0),wr=new L(0,0,1),Tr={type:"added"},_a={type:"removed"},Xt={type:"childadded",child:null},Ui={type:"childremoved",child:null},jt=class s extends hn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ga++}),this.uuid=ms(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let e=new L,t=new dn,n=new je,i=new L(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Re},normalMatrix:{value:new J}}),this.matrix=new Re,this.matrixWorld=new Re,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Wn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Wt.setFromAxisAngle(e,t),this.quaternion.multiply(Wt),this}rotateOnWorldAxis(e,t){return Wt.setFromAxisAngle(e,t),this.quaternion.premultiply(Wt),this}rotateX(e){return this.rotateOnAxis(Mr,e)}rotateY(e){return this.rotateOnAxis(Sr,e)}rotateZ(e){return this.rotateOnAxis(wr,e)}translateOnAxis(e,t){return vr.copy(e).applyQuaternion(this.quaternion),this.position.add(vr.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Mr,e)}translateY(e){return this.translateOnAxis(Sr,e)}translateZ(e){return this.translateOnAxis(wr,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ut.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Nn.copy(e):Nn.set(e,t,n);let i=this.parent;this.updateWorldMatrix(!0,!1),an.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ut.lookAt(an,Nn,this.up):ut.lookAt(Nn,an,this.up),this.quaternion.setFromRotationMatrix(ut),i&&(ut.extractRotation(i.matrixWorld),Wt.setFromRotationMatrix(ut),this.quaternion.premultiply(Wt.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Ae("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Tr),Xt.child=e,this.dispatchEvent(Xt),Xt.child=null):Ae("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(_a),Ui.child=e,this.dispatchEvent(Ui),Ui.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ut.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ut.multiply(e.parent.matrixWorld)),e.applyMatrix4(ut),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Tr),Xt.child=e,this.dispatchEvent(Xt),Xt.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(an,e,xa),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(an,ya,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,i=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*i,r[13]+=n-r[1]*t-r[5]*n-r[9]*i,r[14]+=i-r[2]*t-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(e.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let d=l[c];r(e.shapes,d)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));i.material=a}else i.material=r(e.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(r(e.animations,l))}}if(t){let a=o(e.geometries),l=o(e.materials),c=o(e.textures),h=o(e.images),d=o(e.shapes),p=o(e.skeletons),m=o(e.animations),g=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),p.length>0&&(n.skeletons=p),m.length>0&&(n.animations=m),g.length>0&&(n.nodes=g)}return n.object=i,n;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let i=e.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};jt.DEFAULT_UP=new L(0,1,0);jt.DEFAULT_MATRIX_AUTO_UPDATE=!0;jt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var zr={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},yt={h:0,s:0,l:0},Dn={h:0,s:0,l:0};function Oi(s,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?s+(e-s)*6*t:t<1/2?e:t<2/3?s+(e-s)*6*(2/3-t):s}var Ce=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Ye){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,$e.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=$e.workingColorSpace){return this.r=e,this.g=t,this.b=n,$e.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=$e.workingColorSpace){if(e=ua(e,1),t=se(t,0,1),n=se(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=Oi(o,r,e+1/3),this.g=Oi(o,r,e),this.b=Oi(o,r,e-1/3)}return $e.colorSpaceToWorking(this,i),this}setStyle(e,t=Ye){function n(r){r!==void 0&&parseFloat(r)<1&&De("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:De("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);De("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Ye){let n=zr[e.toLowerCase()];return n!==void 0?this.setHex(n,t):De("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ht(e.r),this.g=ht(e.g),this.b=ht(e.b),this}copyLinearToSRGB(e){return this.r=$t(e.r),this.g=$t(e.g),this.b=$t(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Ye){return $e.workingToColorSpace(Ne.copy(this),e),Math.round(se(Ne.r*255,0,255))*65536+Math.round(se(Ne.g*255,0,255))*256+Math.round(se(Ne.b*255,0,255))}getHexString(e=Ye){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=$e.workingColorSpace){$e.workingToColorSpace(Ne.copy(this),t);let n=Ne.r,i=Ne.g,r=Ne.b,o=Math.max(n,i,r),a=Math.min(n,i,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let d=o-a;switch(c=h<=.5?d/(o+a):d/(2-o-a),o){case n:l=(i-r)/d+(i<r?6:0);break;case i:l=(r-n)/d+2;break;case r:l=(n-i)/d+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=$e.workingColorSpace){return $e.workingToColorSpace(Ne.copy(this),t),e.r=Ne.r,e.g=Ne.g,e.b=Ne.b,e}getStyle(e=Ye){$e.workingToColorSpace(Ne.copy(this),e);let t=Ne.r,n=Ne.g,i=Ne.b;return e!==Ye?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(yt),this.setHSL(yt.h+e,yt.s+t,yt.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(yt),e.getHSL(Dn);let n=Li(yt.h,Dn.h,t),i=Li(yt.s,Dn.s,t),r=Li(yt.l,Dn.l,t);return this.setHSL(n,i,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,i=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*i,this.g=r[1]*t+r[4]*n+r[7]*i,this.b=r[2]*t+r[5]*n+r[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ne=new Ce;Ce.NAMES=zr;function Vr(s){let e={};for(let t in s){e[t]={};for(let n in s[t]){let i=s[t][n];if(Er(i))i.isRenderTargetTexture?(De("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone();else if(Array.isArray(i))if(Er(i[0])){let r=[];for(let o=0,a=i.length;o<a;o++)r[o]=i[o].clone();e[t][n]=r}else e[t][n]=i.slice();else e[t][n]=i}}return e}function Ue(s){let e={};for(let t=0;t<s.length;t++){let n=Vr(s[t]);for(let i in n)e[i]=n[i]}return e}function Er(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function qt(s,e){return!s||s.constructor===e?s:typeof e.BYTES_PER_ELEMENT=="number"?new e(s):Array.prototype.slice.call(s)}function Fn(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var _t=class{constructor(e,t,n,i){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,i=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<i)){for(let a=n+2;;){if(i===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=t[++n],e<i)break e}o=t.length;break t}if(!(e>=r)){let a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let a=n+o>>>1;e<t[a]?o=a:n=a+1}if(i=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,e,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=e*i;for(let o=0;o!==i;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Xn=class extends _t{constructor(e,t,n,i){super(e,t,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ji,endingEnd:Ji}}intervalChanged_(e,t,n){let i=this.parameterPositions,r=e-2,o=e+1,a=i[r],l=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case Ki:r=e,a=2*t-n;break;case Zi:r=i.length-2,a=t+i[r]-i[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Ki:o=e,l=2*n-t;break;case Zi:o=1,l=n+i[1]-i[0];break;default:o=e-1,l=t}let c=(n-t)*.5,h=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this._offsetPrev,d=this._offsetNext,p=this._weightPrev,m=this._weightNext,g=(n-t)/(i-t),_=g*g,S=_*g,E=-p*S+2*p*_-p*g,k=(1+p)*S+(-1.5-2*p)*_+(-.5+p)*g+1,V=(-1-m)*S+(1.5+m)*_+.5*g,P=m*S-m*_;for(let M=0;M!==a;++M)r[M]=E*o[h+M]+k*o[c+M]+V*o[l+M]+P*o[d+M];return r}},qn=class extends _t{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=(n-t)/(i-t),d=1-h;for(let p=0;p!==a;++p)r[p]=o[c+p]*d+o[l+p]*h;return r}},$n=class extends _t{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e){return this.copySampleValue_(e-1)}},Yn=class extends _t{interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,h=this.inTangents,d=this.outTangents;if(!h||!d){let g=(n-t)/(i-t),_=1-g;for(let S=0;S!==a;++S)r[S]=o[c+S]*_+o[l+S]*g;return r}let p=a*2,m=e-1;for(let g=0;g!==a;++g){let _=o[c+g],S=o[l+g],E=m*p+g*2,k=d[E],V=d[E+1],P=e*p+g*2,M=h[P],D=h[P+1],F=va(n,t,k,M,i);r[g]=Hr(F,_,V,D,S)}return r}};function Hr(s,e,t,n,i){let r=1-s;return r*r*r*e+3*r*r*s*t+3*r*s*s*n+s*s*s*i}function ba(s,e,t,n,i){let r=1-s;return 3*r*r*(t-e)+6*r*s*(n-t)+3*s*s*(i-n)}function va(s,e,t,n,i){let r=(s-e)/(i-e);for(let o=0;o<8;o++){let a=Hr(r,e,t,n,i)-s;if(Math.abs(a)<1e-10)break;let l=ba(r,e,t,n,i);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var Ge=class{constructor(e,t,n,i){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=qt(t,this.TimeBufferType),this.values=qt(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:qt(e.times,Array),values:qt(e.values,Array)};let i=e.getInterpolation();i!==e.DefaultInterpolation&&(n.interpolation=i),Fn(e.settings)&&(n.settings={inTangents:qt(e.settings.inTangents,Array),outTangents:qt(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new $n(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new qn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Xn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Yn(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case un:t=this.InterpolantFactoryMethodDiscrete;break;case zn:t=this.InterpolantFactoryMethodLinear;break;case Un:t=this.InterpolantFactoryMethodSmooth;break;case ji:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return De("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return un;case this.InterpolantFactoryMethodLinear:return zn;case this.InterpolantFactoryMethodSmooth:return Un;case this.InterpolantFactoryMethodBezier:return ji}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]+=e;Fn(this.settings)&&(Ar(this.settings.inTangents,e),Ar(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]*=e;Fn(this.settings)&&(Rr(this.settings.inTangents,e),Rr(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,i=n.length,r=0,o=i-1;for(;r!==i&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Ae("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,i=this.values,r=n.length;r===0&&(Ae("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){Ae("KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){Ae("KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(i!==void 0&&aa(i))for(let a=0,l=i.length;a!==l;++a){let c=i[a];if(isNaN(c)){Ae("KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Un,r=e.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=e[a],h=e[a+1];if(c!==h&&(a!==1||c!==e[0]))if(i)l=!0;else{let d=a*n,p=d-n,m=d+n;for(let g=0;g!==n;++g){let _=t[d+g];if(_!==t[p+g]||_!==t[m+g]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];let d=a*n,p=o*n;for(let m=0;m!==n;++m)t[p+m]=t[d+m]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,i=new n(this.name,e,t);return i.createInterpolant=this.createInterpolant,Fn(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Ar(s,e){for(let t=0,n=s.length;t!==n;t+=2)s[t]+=e}function Rr(s,e){for(let t=0,n=s.length;t!==n;t+=2)s[t]*=e}Ge.prototype.ValueTypeName="";Ge.prototype.TimeBufferType=Float32Array;Ge.prototype.ValueBufferType=Float32Array;Ge.prototype.DefaultInterpolation=zn;var bt=class extends Ge{constructor(e,t,n){super(e,t,n)}};bt.prototype.ValueTypeName="bool";bt.prototype.ValueBufferType=Array;bt.prototype.DefaultInterpolation=un;bt.prototype.InterpolantFactoryMethodLinear=void 0;bt.prototype.InterpolantFactoryMethodSmooth=void 0;var jn=class extends Ge{constructor(e,t,n,i){super(e,t,n,i)}};jn.prototype.ValueTypeName="color";var Jn=class extends Ge{constructor(e,t,n,i){super(e,t,n,i)}};Jn.prototype.ValueTypeName="number";var Kn=class extends _t{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(i-t),c=e*a;for(let h=c+a;c!==h;c+=4)je.slerpFlat(r,0,o,c-a,o,c,l);return r}},fn=class extends Ge{constructor(e,t,n,i){super(e,t,n,i)}InterpolantFactoryMethodLinear(e){return new Kn(this.times,this.values,this.getValueSize(),e)}};fn.prototype.ValueTypeName="quaternion";fn.prototype.InterpolantFactoryMethodSmooth=void 0;var vt=class extends Ge{constructor(e,t,n){super(e,t,n)}};vt.prototype.ValueTypeName="string";vt.prototype.ValueBufferType=Array;vt.prototype.DefaultInterpolation=un;vt.prototype.InterpolantFactoryMethodLinear=void 0;vt.prototype.InterpolantFactoryMethodSmooth=void 0;var Zn=class extends Ge{constructor(e,t,n,i){super(e,t,n,i)}};Zn.prototype.ValueTypeName="vector";var Qn=class{constructor(e,t,n){let i=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(h){a++,r===!1&&i.onStart!==void 0&&i.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,i.onProgress!==void 0&&i.onProgress(h,o,a),o===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(h){i.onError!==void 0&&i.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return c.push(h,d),this},this.removeHandler=function(h){let d=c.indexOf(h);return d!==-1&&c.splice(d,2),this},this.getHandler=function(h){for(let d=0,p=c.length;d<p;d+=2){let m=c[d],g=c[d+1];if(m.global&&(m.lastIndex=0),m.test(h))return g}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Gr=new Qn,ei=class{constructor(e){this.manager=e!==void 0?e:Gr,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(i,r){n.load(e,i,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};ei.DEFAULT_MATERIAL_NAME="__DEFAULT";var gs="\\[\\]\\.:\\/",Ma=new RegExp("["+gs+"]","g"),xs="[^"+gs+"]",Sa="[^"+gs.replace("\\.","")+"]",wa=/((?:WC+[\/:])*)/.source.replace("WC",xs),Ta=/(WCOD+)?/.source.replace("WCOD",Sa),Ea=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",xs),Aa=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",xs),Ra=new RegExp("^"+wa+Ta+Ea+Aa+"$"),Ca=["material","materials","bones","map"],ss=class{constructor(e,t,n){let i=n||be.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,i)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},be=class s{constructor(e,t,n){this.path=t,this.parsedPath=n||s.parseTrackName(t),this.node=s.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new s.Composite(e,t,n):new s(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Ma,"")}static parseTrackName(e){let t=Ra.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Ca.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===t||a.uuid===t)return a;let l=n(a.children);if(l)return l}return null},i=n(e.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)e[t++]=n[i]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,i=t.propertyName,r=t.propertyIndex;if(e||(e=s.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){De("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){Ae("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Ae("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Ae("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===c){c=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Ae("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Ae("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Ae("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){Ae("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let o=e[i];if(o===void 0){let c=t.nodeName;Ae("PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!e.geometry){Ae("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Ae("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};be.Composite=ss;be.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};be.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};be.prototype.GetterByBindingType=[be.prototype._getValue_direct,be.prototype._getValue_array,be.prototype._getValue_arrayElement,be.prototype._getValue_toArray];be.prototype.SetterByBindingTypeAndVersioning=[[be.prototype._setValue_direct,be.prototype._setValue_direct_setNeedsUpdate,be.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[be.prototype._setValue_array,be.prototype._setValue_array_setNeedsUpdate,be.prototype._setValue_array_setMatrixWorldNeedsUpdate],[be.prototype._setValue_arrayElement,be.prototype._setValue_arrayElement_setNeedsUpdate,be.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[be.prototype._setValue_fromArray,be.prototype._setValue_fromArray_setNeedsUpdate,be.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Eh=new Float32Array(1);var rs=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,i){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,i){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?De("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var Pa=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ia=`#ifdef USE_ALPHAHASH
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
#endif`,La=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ka=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Na=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Da=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Fa=`#ifdef USE_AOMAP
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
#endif`,Ua=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Oa=`#ifdef USE_BATCHING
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
#endif`,Ba=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,za=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Va=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ha=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Ga=`#ifdef USE_IRIDESCENCE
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
#endif`,Wa=`#ifdef USE_BUMPMAP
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
#endif`,Xa=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,qa=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,$a=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Ya=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,ja=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Ja=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Ka=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Za=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Qa=`#define PI 3.141592653589793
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
} // validated`,el=`vec3 transformedNormal = objectNormal;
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
#endif`,tl=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,nl=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,il=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,sl=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,rl="gl_FragColor = linearToOutputTexel( gl_FragColor );",ol=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,al=`#ifdef USE_ENVMAP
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
#endif`,ll=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,cl=`#ifdef USE_ENVMAP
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
#endif`,ul=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,hl=`#ifdef USE_ENVMAP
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
#endif`,dl=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fl=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,pl=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,ml=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gl=`#ifdef USE_GRADIENTMAP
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
}`,xl=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,yl=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,_l=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,bl=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,vl=`#ifdef USE_ENVMAP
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
#endif`,Ml=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Sl=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,wl=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Tl=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,El=`PhysicalMaterial material;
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
#endif`,Al=`uniform sampler2D dfgLUT;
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
}`,Rl=`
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
#endif`,Cl=`#if defined( RE_IndirectDiffuse )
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
#endif`,Pl=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Il=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Ll=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,kl=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Nl=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Dl=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Fl=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Ul=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Ol=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Bl=`#if defined( USE_POINTS_UV )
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
#endif`,zl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Vl=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Hl=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Gl=`#if defined( USE_MORPHCOLORS )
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
#endif`,Wl=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Xl=`#ifdef USE_MORPHTARGETS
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
#endif`,ql=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$l=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Yl=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,jl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Jl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Kl=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Zl=`#ifdef USE_NORMALMAP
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
#endif`,Ql=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ec=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,tc=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,nc=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ic=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,sc=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,rc=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,oc=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ac=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,lc=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,cc=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,uc=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,hc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,dc=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,fc=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,pc=`float getShadowMask() {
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
}`,mc=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,gc=`#ifdef USE_SKINNING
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
#endif`,xc=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,yc=`#ifdef USE_SKINNING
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
#endif`,_c=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,bc=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,vc=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Mc=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Sc=`#ifdef USE_TRANSMISSION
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
#endif`,wc=`#ifdef USE_TRANSMISSION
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
#endif`,Tc=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ec=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ac=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Rc=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Cc=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Pc=`uniform sampler2D t2D;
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
}`,Ic=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Lc=`uniform float backgroundBlurriness;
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
}`,kc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Nc=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dc=`#include <common>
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
}`,Fc=`#if DEPTH_PACKING == 3200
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
}`,Uc=`#define DISTANCE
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
}`,Oc=`#define DISTANCE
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
}`,Bc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,zc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Vc=`uniform float scale;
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
}`,Hc=`uniform vec3 diffuse;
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
}`,Gc=`#include <common>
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
}`,Wc=`uniform vec3 diffuse;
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
}`,Xc=`#define LAMBERT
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
}`,qc=`#define LAMBERT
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
}`,$c=`#define MATCAP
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
}`,Yc=`#define MATCAP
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
}`,jc=`#define NORMAL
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
}`,Jc=`#define NORMAL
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
}`,Kc=`#define PHONG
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
}`,Zc=`#define PHONG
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
}`,Qc=`#define STANDARD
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
}`,eu=`#define STANDARD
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
}`,tu=`#define TOON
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
}`,nu=`#define TOON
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
}`,iu=`uniform float size;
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
}`,su=`uniform vec3 diffuse;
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
}`,ru=`#include <common>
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
}`,ou=`uniform vec3 color;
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
}`,au=`uniform float rotation;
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
}`,lu=`uniform vec3 diffuse;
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
}`,ne={alphahash_fragment:Pa,alphahash_pars_fragment:Ia,alphamap_fragment:La,alphamap_pars_fragment:ka,alphatest_fragment:Na,alphatest_pars_fragment:Da,aomap_fragment:Fa,aomap_pars_fragment:Ua,batching_pars_vertex:Oa,batching_vertex:Ba,begin_vertex:za,beginnormal_vertex:Va,bsdfs:Ha,iridescence_fragment:Ga,bumpmap_pars_fragment:Wa,clipping_planes_fragment:Xa,clipping_planes_pars_fragment:qa,clipping_planes_pars_vertex:$a,clipping_planes_vertex:Ya,color_fragment:ja,color_pars_fragment:Ja,color_pars_vertex:Ka,color_vertex:Za,common:Qa,defaultnormal_vertex:el,displacementmap_pars_vertex:tl,displacementmap_vertex:nl,emissivemap_fragment:il,emissivemap_pars_fragment:sl,colorspace_fragment:rl,colorspace_pars_fragment:ol,envmap_fragment:al,envmap_common_pars_fragment:ll,envmap_pars_fragment:cl,envmap_pars_vertex:ul,envmap_physical_pars_fragment:vl,envmap_vertex:hl,fog_vertex:dl,fog_pars_vertex:fl,fog_fragment:pl,fog_pars_fragment:ml,gradientmap_pars_fragment:gl,lightmap_pars_fragment:xl,lights_lambert_fragment:yl,lights_lambert_pars_fragment:_l,lights_pars_begin:bl,lights_toon_fragment:Ml,lights_toon_pars_fragment:Sl,lights_phong_fragment:wl,lights_phong_pars_fragment:Tl,lights_physical_fragment:El,lights_physical_pars_fragment:Al,lights_fragment_begin:Rl,lights_fragment_maps:Cl,lights_fragment_end:Pl,lightprobes_pars_fragment:Il,logdepthbuf_fragment:Ll,logdepthbuf_pars_fragment:kl,logdepthbuf_pars_vertex:Nl,logdepthbuf_vertex:Dl,map_fragment:Fl,map_pars_fragment:Ul,map_particle_fragment:Ol,map_particle_pars_fragment:Bl,metalnessmap_fragment:zl,metalnessmap_pars_fragment:Vl,morphinstance_vertex:Hl,morphcolor_vertex:Gl,morphnormal_vertex:Wl,morphtarget_pars_vertex:Xl,morphtarget_vertex:ql,normal_fragment_begin:$l,normal_fragment_maps:Yl,normal_pars_fragment:jl,normal_pars_vertex:Jl,normal_vertex:Kl,normalmap_pars_fragment:Zl,clearcoat_normal_fragment_begin:Ql,clearcoat_normal_fragment_maps:ec,clearcoat_pars_fragment:tc,iridescence_pars_fragment:nc,opaque_fragment:ic,packing:sc,premultiplied_alpha_fragment:rc,project_vertex:oc,dithering_fragment:ac,dithering_pars_fragment:lc,roughnessmap_fragment:cc,roughnessmap_pars_fragment:uc,shadowmap_pars_fragment:hc,shadowmap_pars_vertex:dc,shadowmap_vertex:fc,shadowmask_pars_fragment:pc,skinbase_vertex:mc,skinning_pars_vertex:gc,skinning_vertex:xc,skinnormal_vertex:yc,specularmap_fragment:_c,specularmap_pars_fragment:bc,tonemapping_fragment:vc,tonemapping_pars_fragment:Mc,transmission_fragment:Sc,transmission_pars_fragment:wc,uv_pars_fragment:Tc,uv_pars_vertex:Ec,uv_vertex:Ac,worldpos_vertex:Rc,background_vert:Cc,background_frag:Pc,backgroundCube_vert:Ic,backgroundCube_frag:Lc,cube_vert:kc,cube_frag:Nc,depth_vert:Dc,depth_frag:Fc,distance_vert:Uc,distance_frag:Oc,equirect_vert:Bc,equirect_frag:zc,linedashed_vert:Vc,linedashed_frag:Hc,meshbasic_vert:Gc,meshbasic_frag:Wc,meshlambert_vert:Xc,meshlambert_frag:qc,meshmatcap_vert:$c,meshmatcap_frag:Yc,meshnormal_vert:jc,meshnormal_frag:Jc,meshphong_vert:Kc,meshphong_frag:Zc,meshphysical_vert:Qc,meshphysical_frag:eu,meshtoon_vert:tu,meshtoon_frag:nu,points_vert:iu,points_frag:su,shadow_vert:ru,shadow_frag:ou,sprite_vert:au,sprite_frag:lu},O={common:{diffuse:{value:new Ce(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new J},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new J}},envmap:{envMap:{value:null},envMapRotation:{value:new J},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new J}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new J}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new J},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new J},normalScale:{value:new He(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new J},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new J}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new J}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new J}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ce(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ce(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0},uvTransform:{value:new J}},sprite:{diffuse:{value:new Ce(16777215)},opacity:{value:1},center:{value:new He(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new J},alphaMap:{value:null},alphaMapTransform:{value:new J},alphaTest:{value:0}}},Wr={basic:{uniforms:Ue([O.common,O.specularmap,O.envmap,O.aomap,O.lightmap,O.fog]),vertexShader:ne.meshbasic_vert,fragmentShader:ne.meshbasic_frag},lambert:{uniforms:Ue([O.common,O.specularmap,O.envmap,O.aomap,O.lightmap,O.emissivemap,O.bumpmap,O.normalmap,O.displacementmap,O.fog,O.lights,{emissive:{value:new Ce(0)},envMapIntensity:{value:1}}]),vertexShader:ne.meshlambert_vert,fragmentShader:ne.meshlambert_frag},phong:{uniforms:Ue([O.common,O.specularmap,O.envmap,O.aomap,O.lightmap,O.emissivemap,O.bumpmap,O.normalmap,O.displacementmap,O.fog,O.lights,{emissive:{value:new Ce(0)},specular:{value:new Ce(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ne.meshphong_vert,fragmentShader:ne.meshphong_frag},standard:{uniforms:Ue([O.common,O.envmap,O.aomap,O.lightmap,O.emissivemap,O.bumpmap,O.normalmap,O.displacementmap,O.roughnessmap,O.metalnessmap,O.fog,O.lights,{emissive:{value:new Ce(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ne.meshphysical_vert,fragmentShader:ne.meshphysical_frag},toon:{uniforms:Ue([O.common,O.aomap,O.lightmap,O.emissivemap,O.bumpmap,O.normalmap,O.displacementmap,O.gradientmap,O.fog,O.lights,{emissive:{value:new Ce(0)}}]),vertexShader:ne.meshtoon_vert,fragmentShader:ne.meshtoon_frag},matcap:{uniforms:Ue([O.common,O.bumpmap,O.normalmap,O.displacementmap,O.fog,{matcap:{value:null}}]),vertexShader:ne.meshmatcap_vert,fragmentShader:ne.meshmatcap_frag},points:{uniforms:Ue([O.points,O.fog]),vertexShader:ne.points_vert,fragmentShader:ne.points_frag},dashed:{uniforms:Ue([O.common,O.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ne.linedashed_vert,fragmentShader:ne.linedashed_frag},depth:{uniforms:Ue([O.common,O.displacementmap]),vertexShader:ne.depth_vert,fragmentShader:ne.depth_frag},normal:{uniforms:Ue([O.common,O.bumpmap,O.normalmap,O.displacementmap,{opacity:{value:1}}]),vertexShader:ne.meshnormal_vert,fragmentShader:ne.meshnormal_frag},sprite:{uniforms:Ue([O.sprite,O.fog]),vertexShader:ne.sprite_vert,fragmentShader:ne.sprite_frag},background:{uniforms:{uvTransform:{value:new J},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ne.background_vert,fragmentShader:ne.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new J}},vertexShader:ne.backgroundCube_vert,fragmentShader:ne.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ne.cube_vert,fragmentShader:ne.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ne.equirect_vert,fragmentShader:ne.equirect_frag},distance:{uniforms:Ue([O.common,O.displacementmap,{referencePosition:{value:new L},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ne.distance_vert,fragmentShader:ne.distance_frag},shadow:{uniforms:Ue([O.lights,O.fog,{color:{value:new Ce(0)},opacity:{value:1}}]),vertexShader:ne.shadow_vert,fragmentShader:ne.shadow_frag}};Wr.physical={uniforms:Ue([Wr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new J},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new J},clearcoatNormalScale:{value:new He(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new J},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new J},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new J},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new J},sheen:{value:0},sheenColor:{value:new Ce(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new J},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new J},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new J},transmissionSamplerSize:{value:new He},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new J},attenuationDistance:{value:0},attenuationColor:{value:new Ce(0)},specularColor:{value:new Ce(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new J},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new J},anisotropyVector:{value:new He},anisotropyMap:{value:null},anisotropyMapTransform:{value:new J}}]),vertexShader:ne.meshphysical_vert,fragmentShader:ne.meshphysical_frag};var cu=new J;cu.set(-1,0,0,0,1,0,0,0,1);var fx={[os]:"LINEAR_TONE_MAPPING",[as]:"REINHARD_TONE_MAPPING",[ls]:"CINEON_TONE_MAPPING",[cs]:"ACES_FILMIC_TONE_MAPPING",[hs]:"AGX_TONE_MAPPING",[ds]:"NEUTRAL_TONE_MAPPING",[us]:"CUSTOM_TONE_MAPPING"};var px=new Float32Array(16),mx=new Float32Array(9),gx=new Float32Array(4);var xx={[os]:"Linear",[as]:"Reinhard",[ls]:"Cineon",[cs]:"ACESFilmic",[hs]:"AgX",[ds]:"Neutral",[us]:"Custom"};var yx={[Cr]:"SHADOWMAP_TYPE_PCF",[Pr]:"SHADOWMAP_TYPE_VSM"};var _x={[Nr]:"ENVMAP_MODE_REFRACTION"};var bx={[Ir]:"ENVMAP_BLENDING_MULTIPLY",[Lr]:"ENVMAP_BLENDING_MIX",[kr]:"ENVMAP_BLENDING_ADD"};var uu=new J;uu.set(-1,0,0,0,1,0,0,0,1);var vx=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var ys={format:"portals-level",version:1,id:"cistern",label:"Cistern",style:"cistern",note:"The cistern hall, dumped from world.ts (cisternFromCode) by tools/levelDump.ts, then factored into kit pieces (walls with bays, pilasters, the pierced roof, the gallery, the arcades\u2026) by tools/levelKits.ts: each expands to exactly the boxes it was built from. Its props (the jars, the columns' drums, the fallen stones) are prop pieces, from the code's list by tools/levelProps.ts. The game builds it from this file (world.ts CISTERN_ROOM). Metres, y up, +z south, yaw 0 facing -z.",grid:{snap:.05,major:.5,coarse:1},room:{name:"cistern",inside:{min:[-11,0,-9.8],max:[22,10.5,9.8]},start:{feet:[0,.7,8.8],yaw:0},sun:{dir:[.22,1,.34]},bounce:{pos:[-.17,4.2,-2.1],colour:"#efd9c2",intensity:57},lamps:[{id:"lamp-collapse",pos:[2.1,3,1.66],colour:"#ffc890",intensity:12.8,on:"collapse",note:"A little warmth off the floor where the collapse's blade lands."},{id:"lamp-block",pos:[-2.9,2.4,-5.6],colour:"#ffc890",intensity:8,on:"light-hole",note:"Off the third hole's patch, on and round the fallen block (a pace east of it, so its face isn't a hot spot)."},{id:"lamp-gallery",pos:[6.13,6.6,-8.75],colour:"#ffd9ad",intensity:10.6,on:"gallery-hole",note:"The daylight off the gallery's floor by the door (no brazier now: user)."},{id:"lamp-altar",pos:[16.900000000000002,2.15,-.7],colour:"#ffcb8e",intensity:6,on:"side-chamber",note:"In the side chamber: the gold off the lit altar."},{id:"lamp-vault",pos:[16.700000000000003,4.3,-1.1],colour:"#f2cfa2",intensity:4,on:"side-chamber",note:"The shaft's light thrown back up the vault, warm, from below the first course (it was sky blue, and every course read as a blue band)."},{id:"lamp-pool",pos:[18.3,.15,-1.9],colour:"#86b6c2",intensity:2.5,on:"side-chamber",note:"Under the water's surface: it lights the walls round the pool, not the water."}],sconces:[],shadowReach:24,beds:[],trees:[],openings:[{id:"oculus",axis:1,at:10.5,u:[.79,3.19],v:[.03,2.43],note:"The sun comes down through it onto the floor: its light lands on the lure (the hole is the lure's spot moved up the sun to the roof)."},{id:"collapse",axis:1,at:10.5,u:[3.6,5],v:[3.68,6.28],note:"A narrow gap where the roof has fallen in."},{id:"shrine-hole",axis:1,at:10.5,u:[-9.44,-8.84],v:[5.28,5.88]},{id:"gallery-hole",axis:1,at:10.5,u:[6.77,9.57],v:[-7.08,-6.28]},{id:"light-hole",axis:1,at:10.5,u:[-2.88,-1.38],v:[-3.71,-2.41],note:"User: more light. Its shaft lands at the gallery's foot west of the middle, the darkest part of the room before."},{id:"side-oculus",axis:1,at:10.5,u:[18.091000000000005,20.091000000000005],v:[1.577,3.577],on:"side-chamber",note:"The side chamber's oculus, given where its beam crosses the roof's height (the pool's reflection looks for the sky there)."},{id:"exit",axis:2,at:-9.8,u:[5.53,8.13],v:[4.4,8],note:"The doorway out of the gallery. (The entry is no opening: its slab shuts it, and a shaft of sun through a shut door would show.)"}],puddles:[[.53,6.39,1.5],[-7.61,-4.9,1.3],[9.1,1.14,1.1],[-3.15,7.61,1],[8.31,7.88,1.4],[-9.28,-1.93,.9],[2.71,-6.12,.9],[2.36,1.57,1.3],[4.81,5.25,1.1],[3.41,3.15,.9],[-2.54,-3.41,.8],[-3.68,-6.74,.8],[-8.4,5.25,1],[9.28,-3.85,.9],[-3.85,8.22,.9],[4.9,-5.77,1]]},spots:{walk:.7,water:.45,pool:{x:[14.400000000000002,19.8],z:[-3.2,2.2]},channel:{x:[0,0],z:[0,0]},side:{centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,crown:7.6,oculus:[17.453000000000003,19.453000000000003,.5909999999999997,2.5909999999999997],oculusCentre:[18.453000000000003,1.5909999999999997],oculusRadius:1,lean:[1.353,2.0909999999999997],pool:{x:[14.400000000000002,19.8],z:[-3.2,2.2]},island:[16,18.200000000000003,-1.6,.6000000000000001],altar:[17.1,1.45,-.5],arch:{x:[11,12.200000000000001],z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:{x:[21.1,21.45],z:[-1.05,.050000000000000044],height:2.6}},hall:{x:11,z:9.8},roof:10.5,oculus:[.79,3.19,.03,2.43],collapse:[3.6,5,3.68,6.28],lightHole:[-2.88,-1.38,-3.71,-2.41],block:{x:[-6.29,-4.39],z:[-6.74,-5.34],top:3.2},lure:[-.17,.7,-2.1],altar:[.03,.7,-2.1],gallery:{top:4.4,front:-7,deck:3.9,piers:[-9.19,-6.56,-3.94,-1.31,1.31,3.94,6.56,9.19]},door:{x:[5.53,8.13],y:[4.4,8]},galleryHole:[6.77,9.57,-7.08,-6.28],exit:{pos:[6.83,4.4,-9.8],normal:[0,0,-1],width:2.6,height:3.6},entry:{pos:[0,.7,9.8],normal:[0,0,1],width:2.6,height:3.6},entrySkirt:2.48,ledge:4.8,ledgeFrom:2.67,shrine:{top:5.9,x:[-11,-9.54],z:[1.75,6.39]},shrineHole:[-9.44,-8.84,5.28,5.88],piers:[-4.55,-1.22,3.15,7.53],parapet:5.5},views:[{id:"c-start",label:"Coming in",note:"Eye height where you come in: the floor in its shaft of sun, the gallery on its piers, the doorway out up on the right.",position:[0,2.3200000000000003,8.92],target:[0,2.6,-2.62],fov:70},{id:"c-whole",label:"Whole cistern",note:"The room as a whole: two arcades of piers, the side chamber's arch, the gallery along the north wall.",position:[-5.25,8.4,9.1],target:[.7,1.2,-2.62],fov:62},{id:"c-altar",label:"In the light",note:"Where the oculus's light falls on the floor: where the power lies.",position:[3.15,2.2,2.8],target:[-.18,1.4,-2.1],fov:55},{id:"c-shaft",label:"Up the shafts",note:"The oculus and the collapse, ivy and roots hanging into the light, a fig's leaves over the gap.",position:[-1.93,1.4,2.1],target:[1.93,10,1.22],fov:65},{id:"c-gallery",label:"From the gallery",note:"Only a portal gets you up here: the whole room below, the doorway's daylight along the floor.",position:[-3.15,6.5,-7.52],target:[.7,1,1.75],fov:70},{id:"c-door",label:"The doorway out",note:"From the gallery, the way on: daylight and trees beyond.",position:[3.32,6.0200000000000005,-7.88],target:[6.83,5.8,-14],fov:65},{id:"c-water",label:"Under the gallery",note:"The gallery on its row of piers, open floor under it, the north wall's foot.",position:[-1.75,2,-2.98],target:[.18,2,-9.28],fov:65},{id:"c-decay",label:"Stone and moss",note:"A pier of pale limestone, ivy up it, moss and grime at its foot, ferns along the walk.",position:[6.04,1.9,6.83],target:[7.61,1.6,3.15],fov:60},{id:"c-on-ledge",label:"On the east ledge",note:"Reached only by a fling: drop from the gallery's parapet into a portal on the walk, rise out of its twin under the rope.",position:[9.62,6.42,9.1],target:[-2.45,2.2,-2.45],fov:70},{id:"c-shrine",label:"In the shrine",note:"The highest place, only by portal: an offering jar on its plinth in a shaft of light from a hole in the roof.",position:[-9.97,7.5200000000000005,2.27],target:[-10.33,6.4,5.25],fov:70},{id:"c-ledge",label:"Rope on the ledge",note:"The east aisle's roof, a ledge out of reach: a rope tied off up there, hanging frayed and short.",position:[1.93,2.6,2.98],target:[7.61,4,6.65],fov:60},{id:"c-collapse",label:"Under the collapse",note:"A blade of light through the fallen roof, roots hanging down it, onto the floor.",position:[-.7,1.5,5.42],target:[4.2,6.4,4.73],fov:65}],opening:{clip:"clip:intro",bind:{wall:"entry",look:"lure"}},links:[{id:"door-loop",kind:"seamless-pair",top:"exit",bottom:"entry",slab:"entry-slab",note:"The way out (the exit, on the gallery) leads in through the entry; the slab shuts the entry behind you. The game reads it here (ours/levelStory.ts); wait and close (s) set the slab's timing, 3 and 3.8 when left out."}],triggers:[{id:"t-weird",label:"Huh. That's weird.",after:"door-loop:closed",within:20,look:{toward:"entry",dot:.6},once:"loop",do:[{say:"weird",delay:.45,gain:.6,wet:.08,duckFor:3}],note:"Once the slab is shut behind you (within 20 s), turn round to where the doorway was: under his breath. Once each time round the loop."}],sounds:[{id:"bed",kind:"zone",label:"The hall: its bed and echo",bed:"sound:cistern-ambience",gain:.4,group:"cisternBed",reverb:"cistern",wet:1,fade:2,priority:0,note:"Everywhere in the level (no box): the stereo bed under the placed sounds (wind through the doorway, birds far outside; no water) at 0.4, and the cistern's long dark echo. Was index.tsx's CisternEars."},{id:"drips",kind:"emitter",label:"Drops from the roof",under:{holes:["collapse","oculus"],weights:[.6,.4],land:"floor"},files:["sound:cistern-drips"],play:"random",interval:[.7,3.3],first:.8,again:{chance:.2,after:[.12,.42]},gain:[.16,.38],pitch:[.8,1.25],distance:{ref:1.2,rolloff:1.1,max:40},wet:.75,group:"drips",fade:2.5,note:"One drop at a time, only under the holes (most under the collapse, some through the oculus), landing in the water or on the wet walk; now and then a second just after. Was ours/cisternSound.ts."}],pieces:[{id:"floor",group:"shell",kit:"box",kind:"floor",min:[-11,-.6,-9.8],max:[11,.7,9.8],note:"Level throughout, cut deep, so a portal in it has depth to fall into."},{id:"roof",group:"shell",kit:"slab",kind:"wall",min:[-11.6,10.5,-10.4],max:[11.6,11.1,10.4],params:{holes:["oculus","collapse","shrine-hole","gallery-hole","light-hole"]}},{id:"wall-w",group:"walls",kit:"wall",kind:"wall",min:[-11.6,0,-10.4],max:[-11,10.5,10.4],floorAt:.7,params:{bays:"pilasters-w",band:.5},note:"The west wall, the whole height, cut into bays round its pilasters."},{id:"wall-e-n",group:"walls",kit:"wall",kind:"wall",min:[11,0,-10.4],max:[11.6,10.5,-1.5],floorAt:.7,params:{bays:"pilasters-e",band:.5},note:"The east wall north of the side chamber's arch."},{id:"wall-e-s",group:"walls",kit:"wall",kind:"wall",min:[11,0,.5],max:[11.6,10.5,10.4],floorAt:.7,params:{bays:"pilasters-e",band:.5},note:"The east wall south of the side chamber's arch."},{id:"wall-e-under",group:"walls",kit:"wall",kind:"wall",min:[11,0,-1.5],max:[11.6,.09999999999999998,.5],note:"Under the side chamber's arch floor (the special piece draws the rest round the arch)."},{id:"wall-s-foot-w",group:"walls",kit:"wall",kind:"wall",min:[-11,0,9.8],max:[-1.3,.7,10.4]},{id:"threshold-entry",group:"walls",kit:"wall",kind:"accent",min:[-1.3,0,9.8],max:[1.3,.7,10.4],note:"Threshold, user, image 9: 'incredibly sudden'. Under each doorway the course is the gallery deck's stone, so the floor runs on through the door as one."},{id:"wall-s-foot-e",group:"walls",kit:"wall",kind:"wall",min:[1.3,0,9.8],max:[11,.7,10.4]},{id:"wall-s-w",group:"walls",kit:"wall",kind:"wall",min:[-11,.7,9.8],max:[-1.3,10.5,10.4],floorAt:.7,params:{bays:"pilasters-s",band:.5}},{id:"wall-s-e",group:"walls",kit:"wall",kind:"wall",min:[1.3,.7,9.8],max:[11,10.5,10.4],floorAt:.7,params:{bays:"pilasters-s",band:.5}},{id:"wall-s-over-entry",group:"walls",kit:"wall",kind:"wall",min:[-1.3,4.3,9.8],max:[1.3,10.5,10.4],params:{bays:"pilasters-s",band:.5},note:"Over the entry's doorway."},{id:"wall-n-foot",group:"walls",kit:"wall",kind:"wall",min:[-11,0,-10.4],max:[11,3.9,-9.8],floorAt:.7,note:"The north wall's foot in two, at the gallery's deck: a portal under the gallery stays under it."},{id:"wall-n-deck-w",group:"walls",kit:"wall",kind:"wall",min:[-11,3.9,-10.4],max:[5.53,4.4,-9.8]},{id:"threshold-exit",group:"walls",kit:"wall",kind:"accent",min:[5.53,3.9,-10.4],max:[8.13,4.4,-9.8],note:"The exit's threshold: the gallery deck's stone, so the floor runs on through the door."},{id:"wall-n-deck-e",group:"walls",kit:"wall",kind:"wall",min:[8.13,3.9,-10.4],max:[11,4.4,-9.8]},{id:"wall-n-top",group:"walls",kit:"wall",kind:"wall",min:[-11,8,-10.4],max:[11,10.5,-9.8],params:{bays:"pilasters-n",band:.5},note:"The north wall over the exit's doorway, to the roof."},{id:"wall-n-w",group:"walls",kit:"wall",kind:"wall",min:[-11,4.4,-10.4],max:[5.53,8,-9.8],floorAt:4.4,params:{bays:"pilasters-n"}},{id:"wall-n-e",group:"walls",kit:"wall",kind:"wall",min:[8.13,4.4,-10.4],max:[11,8,-9.8],floorAt:4.4,params:{bays:"pilasters-n"}},{id:"pilasters-w",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:2,face:-11,inward:1,at:[-4.55,-1.22,7.53],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-e",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:2,face:11,inward:-1,at:[-4.55,3.15,7.53],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-s",group:"walls",kit:"pilasters",floorAt:.7,params:{axis:0,face:9.8,inward:-1,at:[-6.56,-2.1,2.1,6.56],y0:.7,top:10,half:.45,depth:.3}},{id:"pilasters-n",group:"walls",kit:"pilasters",params:{axis:0,face:-9.8,inward:1,at:[-8.92,-3.85,1.05],y0:4.4,top:10,half:.45,depth:.3}},{id:"cornice",group:"walls",kit:"cornice",kind:"trim",min:[-11,10,-9.8],max:[11,10.26,9.8],params:{depth:.24}},{id:"exit-stair",group:"doorways",kit:"stair",params:{pos:[6.83,4.4,-9.8],normal:[0,0,-1],width:2.6,height:3.6,wall:.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16},note:"Outside a doorway: the sill-stone, a stair of twelve steps up 2.4 m to the ground beyond, cheek walls either side. None of it takes a portal."},{id:"entry-stair",group:"doorways",kit:"stair",params:{pos:[0,.7,9.8],normal:[0,0,1],width:2.6,height:3.6,wall:.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16}},{id:"side-chamber",group:"side-chamber",kit:"special:side-chamber",params:{centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,altarTop:1.45,hole:1,walk:.7,roof:10.5,arch:{from:11,z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:2.6},note:"User, round 3: a room to the side with the water and the altar, the light on the altar through the ceiling. An octagon off the east wall through a stepped corbel arch; drawn by sideChamber.ts, its solid parts by world.ts sideChamber(). None takes a portal."},{id:"entry-slab",group:"doorways",kit:"box",kind:"hidden",min:[-1.3,.7,9.81],max:[1.3,4.3,10.360000000000001],tag:"entryDoor",note:"The slab that shuts the entry: drawn and moved by cistern.ts (setEntryDoor), slid sideways into the wall to open; the game makes it solid or passable by its tag. Its face a hair behind the wall's, so shut it reads as wall. Takes a portal while shut (playtest 2)."},{id:"gallery",group:"gallery",kit:"gallery",params:{x:[-11,11],wall:-9.8,front:-7,deck:3.9,top:4.4,walk:.7,piers:[-9.19,-6.56,-3.94,-1.31,1.31,3.94,6.56,9.19],beams:[-9.19,-6.56,-3.94,-1.31,1.31,3.94],roof:10.5,parapet:5.5},note:"No lip along the deck's edge: from the fallen block it would be a foothold up to the parapet."},{id:"block",group:"floor",kit:"box",kind:"accent",min:[-6.29,.7,-6.74],max:[-4.39,3.2,-5.34],floorAt:.7,note:"User: something that almost lets you jump up. Its top 2.5 m over the floor, just past a jump and a step up (1.61 + 0.36 m); from its top the parapet is out of reach too. Portals take its faces."},{id:"arcade-w",group:"arcades",kit:"arcade",params:{x:[-8.01,-7.22],piers:[-4.55,-1.22,3.15,7.53],walk:.7,top:10.5}},{id:"arcade-e",group:"arcades",kit:"arcade",params:{x:[7.22,8.01],piers:[-4.55,-1.22,3.15,7.53],walk:.7,top:10.5,low:{from:2.67,top:3.85,cap:4.1}}},{id:"ledge-lintel",group:"arcades",kit:"box",kind:"accent",min:[7.13,4.1,2.67],max:[8.09,4.8,9.8]},{id:"ledge-roof",group:"arcades",kit:"box",kind:"block",min:[8.09,4.4,2.67],max:[11,4.8,9.8],note:"The east aisle's roof behind the lintel: takes a portal (the one block-kind box that does)."},{id:"shrine",group:"shrine",kit:"balcony",params:{x:[-11,-9.54],z:[1.75,6.39],top:5.9,corbels:[2.28,4.07,5.86],plinth:4.07}},{id:"nave-beams",group:"arcades",kit:"beams",kind:"accent",params:{axis:2,across:[-7.91,11],y:[9.9,10.5],at:[-1.22,3.15,7.53],half:.26},note:"Beams across the nave, their ends 10 cm into the piers, not flush with their faces (z-fighting)."},{id:"skirt-w",group:"walls",kit:"box",kind:"trim",min:[-11,.7,-9.8],max:[-10.92,.86,9.8],refuse:!0},{id:"skirt-e-1",group:"walls",kit:"box",kind:"trim",min:[10.92,.7,-9.8],max:[11,.86,-1.66],refuse:!0},{id:"skirt-e-2",group:"walls",kit:"box",kind:"trim",min:[10.92,.7,.66],max:[11,.86,9.8],refuse:!0},{id:"skirt-n",group:"walls",kit:"box",kind:"trim",min:[-11,.7,-9.8],max:[11,.86,-9.72],refuse:!0},{id:"skirt-s-1",group:"walls",kit:"box",kind:"trim",min:[-11,.7,9.66],max:[-2.48,.86,9.74],refuse:!0,note:`By the entry, from inside the pilasters' bases either side of it (user, "end door").`},{id:"skirt-s-2",group:"walls",kit:"box",kind:"trim",min:[2.48,.7,9.66],max:[11,.86,9.74],refuse:!0},{id:"jar-1",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.62,at:[10.24,.7,-5.77],yaw:.3,aged:{seed:1}},note:"Old jars in the aisles and on the gallery, one fallen and broken on its side, some with their rims broken away."},{id:"jar-2",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.47,at:[9.54,.7,-6.21],yaw:2.1,aged:{seed:2,broken:.7}}},{id:"jar-3",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.58,at:[-10.33,.7,7.7],yaw:1.2,aged:{seed:3,broken:.35}}},{id:"jar-4",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.55,at:[-9.45,.85,6.65],yaw:.6,tip:[0,1.4507963267948965],aged:{seed:4,broken:1}}},{id:"jar-gallery",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.66,at:[10.15,4.4,-9.19],yaw:2.6,aged:{seed:5},on:"gallery"}},{id:"column-standing",group:"props",kit:"prop",params:{file:"columns",part:0,height:2.1,at:[-4.81,.7,6.83],yaw:.5},note:"A broken column standing at the walk's south-west corner, and drums of others fallen in the water and the aisle."},{id:"column-drum-1",group:"props",kit:"prop",params:{file:"columns",part:2,height:.62,at:[4.11,.7,.44],yaw:.2,tip:[1.5707963267948966,0],sink:.04,wet:.2}},{id:"column-drum-2",group:"props",kit:"prop",params:{file:"columns",part:3,height:.55,at:[9.1,.7,-2.62],yaw:1.4,tip:[1.5707963267948966,0],sink:.02}},{id:"column-west",group:"props",kit:"prop",params:{file:"columns",part:1,height:1.1,at:[-9.28,.7,-4.81],yaw:-.4}},{id:"jar-shrine",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.62,at:[-10.45,6.45,4.07],yaw:.7,aged:{seed:6},on:"shrine"},note:"On the shrine's plinth, in the light from the hole over it: an offering jar."},{id:"jar-ledge-1",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.5,at:[10.15,4.8,3.76],yaw:.9,aged:{seed:7,broken:.5},on:"ledge-roof"},note:"On the east ledge: the climber's jars."},{id:"jar-ledge-2",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.4,at:[10.33,4.8,8.4],yaw:2.2,tip:[0,1.4707963267948965],aged:{seed:8,broken:.8},on:"ledge-roof"}},{id:"stone-1",group:"props",kit:"prop",params:{file:"fallen_stone",across:1.05,at:[3.24,.7,2.71],yaw:.4,sink:.05,wet:.15},note:`(Coordinator, round 4: the big floor wants things that tell its scale and its story.) Stones fallen from the roof where it gave way (round the collapse's patch of light, east of the way to the lure), and from round the third hole by the block. ("Rock Scan - 13" by Loic Norgeot, Sketchfab, CC BY 4.0, scaled up to roof stones.)`},{id:"stone-2",group:"props",kit:"prop",params:{file:"fallen_stone",across:.55,at:[1.49,.7,3.15],yaw:2.2,sink:.03}},{id:"stone-3",group:"props",kit:"prop",params:{file:"fallen_stone",across:.42,at:[2.98,.7,.88],yaw:1.1,sink:.02}},{id:"stone-4",group:"props",kit:"prop",params:{file:"fallen_stone",across:.3,at:[3.85,.7,1.93],yaw:2.9,sink:.02}},{id:"stone-5",group:"props",kit:"prop",params:{file:"fallen_stone",across:.85,at:[-3.24,.7,-5.25],yaw:.9,sink:.04,wet:.1}},{id:"stone-6",group:"props",kit:"prop",params:{file:"fallen_stone",across:.38,at:[-3.76,.7,-4.29],yaw:2.4,sink:.02}},{id:"stone-7",group:"props",kit:"prop",params:{file:"fallen_stone",across:.6,at:[-6.48,.7,1.4],yaw:1.7,sink:.03}},{id:"stone-8",group:"props",kit:"prop",params:{file:"fallen_stone",across:.5,at:[5.42,.7,-4.73],yaw:.2,sink:.03}},{id:"column-drum-3",group:"props",kit:"prop",params:{file:"columns",part:2,height:.6,at:[-4.02,.7,2.98],yaw:1.2,tip:[1.5707963267948966,0],sink:.03},note:"Another drum of a column out in the west nave."},{id:"jar-toppled",group:"props",kit:"prop",params:{file:"antique_ceramic_vase_01",height:.52,at:[6.04,.86,-1.93],yaw:.5,tip:[0,1.4907963267948965],aged:{seed:9,broken:.6}},note:"A jar toppled by the east arcade."}]};var Xr={format:"portals-assets",version:1,note:"Every shipped asset, by a permanent typed id. ASSETS.md says how to add, rename and check one.",aliases:[],entries:[{id:"model:apollo",kind:"model",label:"Apollo Belvedere",files:["assets/cistern/apollo.gltf.json"],source:{site:"sketchfab",title:"Apollo Belvedere",author:"Rigsters",authorUrl:"https://sketchfab.com/rigsters",url:"https://sketchfab.com/3d-models/apollo-belvedere-9b67614ab3f9422d9f6c88fb4fdd60cc",licence:"CC-BY-4.0"},changes:"simplified to 60% of its triangles, textures re-encoded to 1k JPEG; converted to glTF JSON with embedded data-URI buffers",tags:["cistern","statue","not-placed"],credits:"models",note:"Earlier versions of the cistern (not placed now).",viewer:{group:"Statues and carvings",kind:"gltf"},import:{collision:"box",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},accept:{"bad-origin":"exported about 42 m from its origin; not placed in the game (an earlier cistern's), kept for the Models page; the viewer and the props stand a model by its computed pivot"},height:2.0899,size:[1.3689,2.0899,1.05],pivot:[.1009,-29.7583,30.517],origin:42.625,stats:{tris:30010,verts:22950,meshes:1,tex:1024,bytes:2979695},thumb:"assets/thumbs/apollo.png"}},{id:"model:torso",kind:"model",label:"Torso of Dionysos",files:["assets/cistern/torso.gltf.json"],source:{site:"sketchfab",title:"Marble torso from a statue of Dionysos",author:"Thomas Flynn",authorUrl:"https://sketchfab.com/nebulousflynn",url:"https://sketchfab.com/3d-models/marble-torso-from-a-statue-of-dionysos-de078950bd474c73bb6cd7e1cf31de9b",licence:"CC-BY-4.0"},changes:"simplified to 60%, textures re-encoded to 1k JPEG; converted to glTF JSON with embedded data-URI buffers",tags:["cistern","statue","not-placed"],credits:"models",note:"Earlier versions of the cistern (not placed now).",viewer:{group:"Statues and carvings",kind:"gltf"},import:{scale:.25,scaleNote:"about life size",collision:"box",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},accept:{"budget-tris":"not placed in the game (an earlier cistern's), kept for the Models page"},height:1.0527,size:[.8035,1.0527,.4339],pivot:[.3636,-5.8263,-1.4018],origin:1.501,stats:{tris:44626,verts:24895,meshes:1,tex:1024,bytes:1658894},thumb:"assets/thumbs/torso.png"}},{id:"model:olmec",kind:"model",label:"Olmec head",files:["assets/stairhall/olmec_head.gltf.json"],source:{site:"sketchfab",title:"Olmec Head",author:"rmark",authorUrl:"https://sketchfab.com/rmark",url:"https://sketchfab.com/3d-models/olmec-head-ee3dbc67de9c44e59fe6be774510e8f7",licence:"CC-BY-4.0"},changes:"simplified to 25% of its triangles (meshoptimizer), texture re-encoded to 1k JPEG, converted to glTF JSON with an embedded data-URI buffer, its colour greyed in the game",tags:["stairhall","statue"],credits:"models",note:"Stair hall: the landmark, lying on its cheek at the nave's east end (greyed toward the room's sandstone in the game).",viewer:{group:"Statues and carvings",kind:"gltf",view:[-60,12]},import:{scale:.5,scaleNote:"about 3 m, as in the stair hall",collision:"box",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},height:2.9663,size:[1.5416,2.9663,2.9996],pivot:[-4e-4,-2.9666,1e-4],origin:1.483,stats:{tris:34747,verts:29524,meshes:2,tex:1024,bytes:1329810},thumb:"assets/thumbs/olmec.png"}},{id:"model:tlaloc",kind:"model",label:"Tl\xE1loc mask",files:["assets/cistern/tlaloc_mask.gltf.json"],source:{site:"sketchfab",title:"tlaloc mask",author:"franchus",url:"https://sketchfab.com/3d-models/tlaloc-mask-997aed9787a5445dabfb6ca954cb0de8",licence:"CC-BY-4.0"},changes:"converted to glTF JSON",tags:["cistern","statue","not-placed"],credits:"models",note:"Tried as the cistern's fountain heads (not placed now).",viewer:{group:"Statues and carvings",kind:"gltf"},import:{scale:.001,scaleNote:"file in millimetres",collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:.7658,size:[.6692,.7658,.3339],pivot:[.0478,-382.7567,-73.2117],origin:.39,stats:{tris:18014,verts:17608,meshes:1,tex:512,bytes:1861788},thumb:"assets/thumbs/tlaloc.png"}},{id:"model:lion",kind:"model",label:"Lion head",files:["assets/cistern/lion_head.gltf.json"],source:{site:"polyhaven",title:"lion_head",author:"Tina",url:"https://polyhaven.com/a/lion_head",licence:"CC0-1.0"},changes:"decimated to 40%; 1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json",tags:["cistern","statue","not-placed"],credits:"models",note:"Earlier versions of the cistern: fountain heads (not placed now).",viewer:{group:"Statues and carvings",kind:"gltf"},import:{collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:.4364,size:[.3208,.4364,.2066],pivot:[-.0018,0,0],origin:.002,stats:{tris:18884,verts:10597,meshes:1,tex:512,bytes:869672},thumb:"assets/thumbs/lion.png"}},{id:"model:vase",kind:"model",label:"Ceramic vase",files:["assets/cistern/antique_ceramic_vase_01.gltf.json"],source:{site:"polyhaven",title:"antique_ceramic_vase_01",author:"James Ray Cock",url:"https://polyhaven.com/a/antique_ceramic_vase_01",licence:"CC0-1.0"},changes:"1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json",tags:["cistern","stairhall","prop"],credits:"models",note:"Cistern and stair hall: the jars in the aisles, on the gallery and the shrine, 0.40 to 0.66 m tall (aged and broken in the game).",viewer:{group:"Props",kind:"gltf"},import:{scale:1.36,scaleNote:"0.60 m, like the game's jars",collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:.5978,size:[.3468,.5978,.3468],pivot:[0,-1e-4,0],origin:0,stats:{tris:9408,verts:5024,meshes:1,tex:512,bytes:424012},thumb:"assets/thumbs/vase.png"}},{id:"model:columns",kind:"model",label:"Broken column set",files:["assets/cistern/columns.gltf.json"],source:{site:"sketchfab",title:"Broken Medieval column set",author:"Sousinho",authorUrl:"https://sketchfab.com/sousinho",url:"https://sketchfab.com/3d-models/broken-medieval-column-set-962ed874cf9a4db5bc5405584c29b664",licence:"CC-BY-4.0"},changes:"textures re-encoded to 512 px JPEG; converted to glTF JSON with embedded data-URI buffers",tags:["cistern","stairhall","prop"],credits:"models",note:"Cistern and stair hall: the broken column at the walk's corner, fallen drums, the stepping stones (one part each).",viewer:{group:"Props",kind:"gltf",view:[20,14]},import:{scale:.159,scaleNote:"the tallest 2.1 m, as in the cistern",set:!0,collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:2.0888,size:[3.3208,2.0963,.4074],pivot:[-9.1687,-.2379,-.0074],origin:1.458,parts:[[.3763,2.0888,.3664],[.3747,2.0799,.3845],[.4054,1.6834,.4041],[.3443,1.2585,.3391]],stats:{tris:4664,verts:2624,meshes:4,tex:512,bytes:862311},thumb:"assets/thumbs/columns.png"}},{id:"model:brazier",kind:"model",label:"Medieval brazier",files:["assets/cistern/brazier.gltf.json"],source:{site:"sketchfab",title:"Medieval Brazier",author:"Sky_Hunter",authorUrl:"https://sketchfab.com/Sky_Hunter",url:"https://sketchfab.com/3d-models/medieval-brazier-cff29e533e3a4298a5d112cf7bb2558c",licence:"CC-BY-4.0"},changes:"textures re-encoded to 512 px JPEG; converted to glTF JSON with embedded data-URI buffers",tags:["cistern","prop","not-placed"],credits:"models",note:"Earlier versions of the cistern (not placed now).",viewer:{group:"Props",kind:"gltf"},import:{scale:.01,scaleNote:"file in centimetres",collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:.9071,size:[1.0579,.9071,1.0242],pivot:[.0071,.3884,.0322],origin:.004,stats:{tris:1180,verts:1325,meshes:1,tex:512,bytes:417767},thumb:"assets/thumbs/brazier.png"}},{id:"model:knife",kind:"model",label:"Ceremonial knife",files:["assets/models/knife_ceremonial.gltf.json"],source:{site:"sketchfab",title:"Shabby Knife",author:"Hesoyam",authorUrl:"https://sketchfab.com/soup110",url:"https://sketchfab.com/3d-models/shabby-knife-c057c08a4d3d4b6aa6f50b39eb1d81ec",licence:"CC-BY-4.0"},changes:"restyled (new blade, engraved silver bolster, carved handle); blade, bolster and carvings modelled from code (knifeStyle.ts)",tags:["hands","knife"],credits:"models",note:"The found knife: picked up, looked over and pocketed. Shown in its game material (knifeStyle.ts).",viewer:{group:"In the hand",kind:"knife",view:[30,34],aim:.12},import:{rot:[0,0,1.5707963267948966],collision:"none",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},accept:{validator:"196 zero-length normals at degenerate vertices, from knifestyle/build.py (the knife's look is knifeStyle.ts's); normalise or drop them in the builder when it is next run","budget-tris":"the hero in the hand, built in code to be seen at 20-40 cm (MODELS-SKILL.md \xA74)"},height:.0234,size:[.2955,.0234,.0432],pivot:[-.0783,-.0117,.0034],origin:.079,stats:{tris:67808,verts:36432,meshes:1,tex:1024,bytes:4420674}}},{id:"model:knife-scan",kind:"model",label:"Shabby knife (the scan)",files:["assets/models/knife.gltf.json"],source:{site:"sketchfab",title:"Shabby Knife",author:"Hesoyam",authorUrl:"https://sketchfab.com/soup110",url:"https://sketchfab.com/3d-models/shabby-knife-c057c08a4d3d4b6aa6f50b39eb1d81ec",licence:"CC-BY-4.0"},changes:"converted to glTF JSON",tags:["knife","not-placed"],credits:"models",note:"The scan the ceremonial knife restyles (not shown in the game now).",viewer:{group:"In the hand",kind:"gltf",view:[30,34],aim:.12},import:{scale:.2165,scaleNote:"0.30 m, the game's knife",rot:[0,0,1.5707963267948966],collision:"none",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},height:.0346,size:[.3001,.0346,.0869],pivot:[-.5644,-.08,-.0186],origin:.123,stats:{tris:3010,verts:3202,meshes:1,tex:1024,bytes:2843653},thumb:"assets/thumbs/knife-scan.png"}},{id:"model:dagger",kind:"model",label:"Ornate dagger",files:["assets/cistern/ornate_medieval_dagger.gltf.json"],source:{site:"polyhaven",title:"ornate_medieval_dagger",author:"Sofia Pahaoja",url:"https://polyhaven.com/a/ornate_medieval_dagger",licence:"CC0-1.0"},changes:"1k textures, re-encoded to 512 px JPEG, embedded in .gltf.json",tags:["stairhall","prop"],credits:"models",note:"Stair hall: on the low altar.",viewer:{group:"In the hand",kind:"gltf",view:[30,34],aim:.12},import:{rot:[-1.5707963267948966,0,0],collision:"none",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},height:.025,size:[.1201,.025,.3489],pivot:[.0199,-.0125,-.0958],origin:.099,stats:{tris:6290,verts:3887,meshes:2,tex:512,bytes:473662},thumb:"assets/thumbs/dagger.png"}},{id:"model:hands",kind:"model",label:"Procedural hands",files:[],module:"src/ours/hands.js",source:{site:"own",title:"Procedural hands",author:"Portals",licence:"MIT"},changes:"built from code (hands.js)",tags:["hands"],credits:"prose",note:"The player's hands (the default), live: pick a pose or play a gesture.",viewer:{group:"Hands",kind:"hands",float:.08,view:[18,24]},import:{collision:"none",portals:!1,note:"made in code (src/ours/hands.js): nothing to measure"}},{id:"model:ground-moss",kind:"model",label:"Ground moss",files:["assets/cistern/ground_moss.gltf.json"],source:{site:"sketchfab",title:"Ground moss fores square 2k",author:"3dhdscan",authorUrl:"https://sketchfab.com/3dhdscan",url:"https://sketchfab.com/3d-models/ground-moss-fores-square-2k-8b5699d30035485c9564035bb4458a91",licence:"CC-BY-4.0"},changes:"simplified to ~1.5k triangles, textures re-encoded to 1k JPEG, its packed AO map dropped; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers",tags:["cistern","dressing"],credits:"models",note:"The moss along the walls' and piers' feet, on the ledges, the deck and the block, and round the sunlit patches (cisternMoss.ts).",viewer:{group:"Dressing",kind:"gltf"},import:{collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.1768,size:[.9588,.1768,.9588],pivot:[.0309,-.028,.0045],origin:.042,stats:{tris:1459,verts:1093,meshes:1,tex:1024,bytes:1681270},thumb:"assets/thumbs/ground-moss.png"}},{id:"model:fallen-stone",kind:"model",label:"Fallen stone",files:["assets/cistern/fallen_stone.gltf.json"],source:{site:"sketchfab",title:"Rock Scan - 13",author:"Loic Norgeot",authorUrl:"https://sketchfab.com/norgeotloic",url:"https://sketchfab.com/3d-models/rock-scan-13-8ffb23ed14824fc29f53dde52398e22b",licence:"CC-BY-4.0"},changes:"textures re-encoded to 512 px JPEG, its packed AO map dropped; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers",tags:["cistern","prop"],credits:"models",note:"Stones fallen from the roof, scaled up (the level's stone props).",viewer:{group:"Props",kind:"gltf"},import:{scale:5,scaleNote:"about 0.6 m across; the cistern places it 0.3-1.05 m across",collision:"box",portals:!1,class:"room",budget:{tris:2e4,tex:1024,bytes:5e6},height:.6502,size:[.6053,.6502,.7175],pivot:[0,-.065,0],origin:.325,stats:{tris:5e3,verts:2642,meshes:1,tex:512,bytes:334313},thumb:"assets/thumbs/fallen-stone.png"}},{id:"model:beech-fern",kind:"model",label:"Beech fern",files:["assets/cistern/beech_fern.gltf.json"],source:{site:"sketchfab",title:"Realistic Beech Fern Plant | Games | Film",author:"3D Environment Artist Shop",authorUrl:"https://sketchfab.com/3d-artist-shop",url:"https://sketchfab.com/3d-models/realistic-beech-fern-plant-games-film-adf1e8832cf74a8a94c98792fa1d9088",licence:"CC-BY-4.0"},changes:"textures re-encoded to 512 px, colour kept as PNG for its cut-out; geometry simplified (meshoptimizer), textures resized and re-encoded, converted to glTF JSON with embedded data-URI buffers",tags:["cistern","dressing"],credits:"models",note:"Ferns near the light (cisternMoss.ts).",viewer:{group:"Dressing",kind:"gltf"},import:{collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.5222,size:[.9786,.5222,.8895],pivot:[-.051,-.0283,-.0057],origin:.059,stats:{tris:4013,verts:2901,meshes:1,tex:1024,bytes:1479755},thumb:"assets/thumbs/beech-fern.png"}},{id:"model:dressing-fern",kind:"model",label:"Fern (dressing)",files:["assets/29-portal/dressing/fern.gltf.json"],source:{site:"sketchfab",title:"Realistic HD Common polypody fern (43/55)",author:"PlantCatalog",authorUrl:"https://sketchfab.com/PlantCatalog",url:"https://sketchfab.com/3d-models/realistic-hd-common-polypody-fern-4355-891b474098c54e8db9d5fb07b372e2c9",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Ferns round the sun patches. (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{set:!0,collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.3399,size:[.6321,.3409,.8237],pivot:[-.0482,-.0816,.2262],origin:.245,parts:[[.6321,.3399,.7847],[.5937,.326,.643],[.132,.2236,.1133]],stats:{tris:1248,verts:1014,meshes:3,tex:512,bytes:1300702},thumb:"assets/thumbs/dressing-fern.png"}},{id:"model:dressing-ferngrass",kind:"model",label:"Fern grass (dressing)",files:["assets/29-portal/dressing/ferngrass.gltf.json"],source:{site:"sketchfab",title:"fern grass 02",author:"POLYSCAN",authorUrl:"https://sketchfab.com/POLYSCAN3D",url:"https://sketchfab.com/3d-models/fern-grass-02-93d1f6a261e24b8394d0ea41cf985ef9",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Fern-grass clumps in the gardens. (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{scale:4,scaleNote:"about 0.35 m across; the dressing places it 0.25-0.6 m across",collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.1114,size:[.318,.1114,.3422],pivot:[.0193,-.0089,-.0112],origin:.096,stats:{tris:2128,verts:2108,meshes:1,tex:512,bytes:438991},thumb:"assets/thumbs/dressing-ferngrass.png"}},{id:"model:dressing-groundmoss",kind:"model",label:"Ground moss (dressing)",files:["assets/29-portal/dressing/groundmoss.gltf.json"],source:{site:"sketchfab",title:"Ground moss fores square 2k",author:"3dhdscan",authorUrl:"https://sketchfab.com/3dhdscan",url:"https://sketchfab.com/3d-models/ground-moss-fores-square-2k-8b5699d30035485c9564035bb4458a91",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Moss cushions in the gardens. (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},accept:{"budget-tris":"scattered by the cistern's dressing code (envprops.ts); decimate when next touched"},height:.1768,size:[.9588,.1768,.9588],pivot:[.0309,-.028,.0045],origin:.042,stats:{tris:9770,verts:5593,meshes:1,tex:512,bytes:877628},thumb:"assets/thumbs/dressing-groundmoss.png"}},{id:"model:dressing-ivy",kind:"model",label:"Ivy (dressing)",files:["assets/29-portal/dressing/ivy.gltf.json"],source:{site:"sketchfab",title:"Ivy",author:"Daniel Gryningstjerna",authorUrl:"https://sketchfab.com/dangry",url:"https://sketchfab.com/3d-models/ivy-d8991bd2a8c84e96b15a721a833bd4c3",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Ivy hanging from the holes' rims. (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{scale:.01,scaleNote:"file in centimetres",collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:2.3545,size:[2,2.3545,.6787],pivot:[0,-214.4747,-3.4943],origin:2.145,stats:{tris:1044,verts:1564,meshes:2,tex:512,bytes:995969},thumb:"assets/thumbs/dressing-ivy.png"}},{id:"model:dressing-mossrock",kind:"model",label:"Moss rock (dressing)",files:["assets/29-portal/dressing/mossrock.gltf.json"],source:{site:"sketchfab",title:"Moss Rock 14 (Free) Rock Pack Vol.2",author:"Kless",authorUrl:"https://sketchfab.com/klessgyzen",url:"https://sketchfab.com/3d-models/moss-rock-14-free-rock-pack-vol2-f612d3d436784570a19893e89c94019f",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Mossy fallen blocks in the rubble. (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{scale:.2,scaleNote:"about 0.6 m across; the dressing places it 0.3-0.6 m across",collision:"box",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},accept:{"budget-tris":"scattered by the cistern's dressing code (envprops.ts); decimate when next touched"},height:.3524,size:[.575,.3524,.334],pivot:[.0463,-.8494,-6.3375],origin:1.279,stats:{tris:7928,verts:4189,meshes:1,tex:1024,bytes:634353},thumb:"assets/thumbs/dressing-mossrock.png"}},{id:"model:dressing-rocks",kind:"model",label:"Rocks (dressing)",files:["assets/29-portal/dressing/rocks.gltf.json"],source:{site:"sketchfab",title:"Lowpoly Rocks - Free Download",author:"Lo\xEFc Norgeot",authorUrl:"https://sketchfab.com/norgeotloic",url:"https://sketchfab.com/3d-models/lowpoly-rocks-free-download-c5da5675001f4bec9ecfbc8343453417",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Rubble and chips (14 of its rocks). (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{scale:.003,scaleNote:"each rock about 0.3 m; the dressing places them 0.1-0.4 m across",set:!0,collision:"box",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.2966,size:[4.1728,.3273,.5847],pivot:[824.2741,-54.5733,746.3844],origin:3.34,parts:[[.2848,.2966,.2398],[.2867,.2931,.2102],[.2955,.2563,.2153],[.2938,.2548,.2031],[.297,.2473,.2165],[.295,.2378,.1725],[.2931,.2372,.221],[.2984,.2039,.204],[.2981,.2014,.2072],[.2818,.1906,.1864],[.2976,.1898,.155],[.2924,.1875,.1797]],stats:{tris:2100,verts:1958,meshes:14,tex:256,bytes:1640412},thumb:"assets/thumbs/dressing-rocks.png"}},{id:"model:dressing-sticks",kind:"model",label:"Sticks (dressing)",files:["assets/29-portal/dressing/sticks.gltf.json"],source:{site:"sketchfab",title:"Lowpoly Sticks - Free Download",author:"Lo\xEFc Norgeot",authorUrl:"https://sketchfab.com/norgeotloic",url:"https://sketchfab.com/3d-models/lowpoly-sticks-free-download-ca6179af591c417fb4a124f605b6e63d",licence:"CC-BY-4.0"},changes:"converted, textures resized (256-1024 px, metal/rough maps dropped)",tags:["cistern","dressing"],credits:"models",note:"Twigs (8 of its sticks). (envprops.ts)",viewer:{group:"Dressing",kind:"gltf"},import:{scale:.2,scaleNote:"each stick about 0.25 m; the dressing places them 0.14-0.32 m across",set:!0,collision:"none",portals:!1,class:"background",budget:{tris:5e3,tex:1024,bytes:5e6},height:.0346,size:[.666,.0365,.4953],pivot:[-779.8851,-.0931,121.021],origin:157.844,parts:[[.0755,.0346,.2486],[.0377,.0335,.2528],[.0332,.032,.2086],[.025,.0299,.174],[.0296,.0282,.1949],[.0231,.0251,.1661],[.0251,.0238,.2158],[.0213,.0201,.1669]],stats:{tris:1200,verts:1226,meshes:8,tex:256,bytes:618480},thumb:"assets/thumbs/dressing-sticks.png"}},{id:"model:rigged-hand",kind:"model",label:"Rigged hand (scan)",files:["assets/models/rigged_hand.gltf.json","assets/models/rigged_hand.glb"],shipped:!1,source:{site:"sketchfab",title:"Rigged hand",author:"Elena FF",licence:"CC-BY-SA-4.0"},changes:'tried for the hands and turned down (DECISIONS.md, Hands); loaded only with "scanned" in the address',tags:["hands","not-placed"],credits:"none",note:"Not published (release/exclude.json): the procedural hands are the game's. Its Sketchfab address is not in the notes.",import:{collision:"none",portals:!1,class:"hero",budget:{tris:4e4,tex:2048,bytes:5e6},accept:{validator:"not shipped (release/exclude.json): the scanned rig from the hands trial, kept in the source only","budget-bytes":"not shipped (release/exclude.json)"},height:1.48,size:[.6051,1.48,2.1509],pivot:[-.0774,-.4064,-1.213],origin:1.282,stats:{tris:28994,verts:16330,meshes:1,tex:2048,bytes:5065843}}},{id:"tex:dirty-concrete",kind:"tex",label:"Dirty Concrete",files:["assets/29-portal/dirty_concrete_diff_2k.jpg","assets/29-portal/dirty_concrete_nor_gl_2k.jpg","assets/29-portal/1k/dirty_concrete_diff_1k.jpg","assets/29-portal/1k/dirty_concrete_nor_gl_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"Dirty Concrete"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The hall's walls."},{id:"tex:concrete-pavement",kind:"tex",label:"Concrete Pavement",files:["assets/29-portal/concrete_pavement_diff_2k.jpg","assets/29-portal/concrete_pavement_nor_gl_2k.jpg","assets/29-portal/concrete_pavement_rough_2k.jpg","assets/29-portal/1k/concrete_pavement_diff_1k.jpg","assets/29-portal/1k/concrete_pavement_nor_gl_1k.jpg","assets/29-portal/1k/concrete_pavement_rough_1k.jpg"],source:{site:"polyhaven",author:"Charlotte Baglioni",licence:"CC0-1.0",title:"Concrete Pavement"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The hall's floor."},{id:"tex:oak-veneer-05",kind:"tex",label:"Oak Veneer 05",files:["assets/29-portal/oak_veneer_05_diff_2k.jpg","assets/29-portal/oak_veneer_05_nor_gl_2k.jpg","assets/29-portal/oak_veneer_05_rough_2k.jpg","assets/29-portal/1k/oak_veneer_05_diff_1k.jpg","assets/29-portal/1k/oak_veneer_05_nor_gl_1k.jpg","assets/29-portal/1k/oak_veneer_05_rough_1k.jpg"],source:{site:"polyhaven",author:"Jenelle van Heerden",licence:"CC0-1.0",title:"Oak Veneer 05"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The gallery's floor."},{id:"tex:red-brick-03",kind:"tex",label:"Red Brick 03",files:["assets/29-portal/red_brick_03_diff_2k.jpg","assets/29-portal/red_brick_03_nor_gl_2k.jpg","assets/29-portal/1k/red_brick_03_diff_1k.jpg","assets/29-portal/1k/red_brick_03_nor_gl_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"Red Brick 03"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The night atrium's walls."},{id:"tex:granite-tile",kind:"tex",label:"Granite Tile",files:["assets/29-portal/granite_tile_diff_2k.jpg","assets/29-portal/granite_tile_nor_gl_2k.jpg","assets/29-portal/1k/granite_tile_diff_1k.jpg","assets/29-portal/1k/granite_tile_nor_gl_1k.jpg"],source:{site:"polyhaven",author:"Charlotte Baglioni",licence:"CC0-1.0",title:"Granite Tile"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The night atrium's floor."},{id:"tex:coast-sand-rocks-02",kind:"tex",label:"Coast Sand Rocks 02",files:["assets/29-portal/coast_sand_rocks_02_diff_2k.jpg","assets/29-portal/coast_sand_rocks_02_nor_gl_2k.jpg","assets/29-portal/1k/coast_sand_rocks_02_diff_1k.jpg","assets/29-portal/1k/coast_sand_rocks_02_nor_gl_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"Coast Sand Rocks 02"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The courtyard's sandstone."},{id:"tex:sand",kind:"tex",label:"Sand 01",files:["assets/29-portal/sand_diff_2k.jpg","assets/29-portal/sand_nor_2k.jpg","assets/29-portal/1k/sand_diff_1k.jpg","assets/29-portal/1k/sand_nor_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"Sand 01"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The courtyard's floor."},{id:"tex:bark-brown-02",kind:"tex",label:"Bark Brown 02",files:["assets/29-portal/bark_brown_02_diff_1k.jpg","assets/29-portal/bark_brown_02_nor_gl_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"Bark Brown 02"},changes:"1k copies made offline (portal/1k)",tags:["hall"],credits:"textures",note:"The trees' bark, copied from the Tension day."},{id:"tex:moss003",kind:"tex",label:"Moss003",files:["assets/29-portal/moss_diff_1k.jpg"],source:{site:"ambientcg",title:"Moss003",licence:"CC0-1.0"},tags:["hall"],credits:"textures",note:"The moss on the floors, ledges and wall feet, copied from the Moss day."},{id:"tex:large-sandstone-blocks",kind:"tex",label:"large_sandstone_blocks",files:["assets/cistern/large_sandstone_blocks_diff_2k.jpg","assets/cistern/large_sandstone_blocks_nor_gl_2k.jpg","assets/cistern/large_sandstone_blocks_rough_2k.jpg","assets/cistern/1k/large_sandstone_blocks_diff_1k.jpg","assets/cistern/1k/large_sandstone_blocks_nor_gl_1k.jpg","assets/cistern/1k/large_sandstone_blocks_rough_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"large_sandstone_blocks",url:"https://polyhaven.com/a/large_sandstone_blocks"},changes:"re-encoded (JPEG q82/q88) and downsized for the 1k set",tags:["cistern","stairhall"],credits:"textures",note:"The dark ashlar walls, roof, gallery."},{id:"tex:large-sandstone-blocks-01",kind:"tex",label:"large_sandstone_blocks_01",files:["assets/cistern/large_sandstone_blocks_01_diff_2k.jpg","assets/cistern/large_sandstone_blocks_01_nor_gl_2k.jpg","assets/cistern/large_sandstone_blocks_01_rough_2k.jpg","assets/cistern/1k/large_sandstone_blocks_01_diff_1k.jpg","assets/cistern/1k/large_sandstone_blocks_01_nor_gl_1k.jpg","assets/cistern/1k/large_sandstone_blocks_01_rough_1k.jpg"],source:{site:"polyhaven",author:"Rob Tuytel",licence:"CC0-1.0",title:"large_sandstone_blocks_01",url:"https://polyhaven.com/a/large_sandstone_blocks_01"},changes:"re-encoded (JPEG q82/q88) and downsized for the 1k set",tags:["cistern","stairhall"],credits:"textures",note:"The pale limestone (piers, panels, walk, island)."},{id:"tex:carvings",kind:"tex",label:"Carvings (sun, procession, fret, glyphs)",files:["assets/carvings/carvings.json","assets/carvings/fret_hac.jpg","assets/carvings/fret_line_hac.jpg","assets/carvings/fret_line_nor_gl.jpg","assets/carvings/fret_nor_gl.jpg","assets/carvings/glyphs_hac.jpg","assets/carvings/glyphs_line_hac.jpg","assets/carvings/glyphs_line_nor_gl.jpg","assets/carvings/glyphs_nor_gl.jpg","assets/carvings/procession_hac.jpg","assets/carvings/procession_line_hac.jpg","assets/carvings/procession_line_nor_gl.jpg","assets/carvings/procession_nor_gl.jpg","assets/carvings/sun_hac.jpg","assets/carvings/sun_line_hac.jpg","assets/carvings/sun_line_nor_gl.jpg","assets/carvings/sun_nor_gl.jpg"],module:"src/ours/carvings.ts",source:{site:"own",title:"Carvings",author:"Portals",licence:"CC0-1.0"},changes:"our own designs, drawn procedurally by port/tools/carvings.py and carvelib.py (no image traced or copied). Inspired by pre-Columbian sculpture (the Mexica Sun Stone, Yaxchilan's lintels, Mitla's step frets). The glyphs are invented and say nothing. Maps: _nor_gl = OpenGL normal; _hac = R height, G ambient occlusion, B convexity (0.5 flat)",tags:["cistern","stairhall"],credits:"textures",note:"Each as a relief (<name>_*) and as line carving (<name>_line_*); carvings.json describes them."},{id:"image:phone-postcard",kind:"image",label:"Phone postcard",files:["assets/phone/cistern.jpg"],source:{site:"own",licence:"UNKNOWN"},tags:["phone"],credits:"none",note:"The picture on the phone notice (out/index.html #phone): a view of the cistern from the game. Its licence is not written down anywhere."},{id:"image:model-thumbs",kind:"image",label:"Model thumbnails",files:["assets/thumbs/apollo.png","assets/thumbs/beech-fern.png","assets/thumbs/brazier.png","assets/thumbs/columns.png","assets/thumbs/dagger.png","assets/thumbs/dressing-fern.png","assets/thumbs/dressing-ferngrass.png","assets/thumbs/dressing-groundmoss.png","assets/thumbs/dressing-ivy.png","assets/thumbs/dressing-mossrock.png","assets/thumbs/dressing-rocks.png","assets/thumbs/dressing-sticks.png","assets/thumbs/fallen-stone.png","assets/thumbs/ground-moss.png","assets/thumbs/knife-scan.png","assets/thumbs/lion.png","assets/thumbs/olmec.png","assets/thumbs/tlaloc.png","assets/thumbs/torso.png","assets/thumbs/vase.png"],source:{site:"own",licence:"LicenseRef-each-model",note:"Renders of the models, each under its own model's licence and credit (credits.md, Models)."},tags:["thumbs","models"],credits:"none",note:"Each model in the Models page's grey studio, 256 px (tools/thumbs.js): the Levels page's asset drawer."},{id:"font:inter",kind:"font",label:"Inter",files:["assets/fonts/inter-latin-wght.woff2"],source:{site:"own-copy",title:"Inter",author:"The Inter Project Authors",licence:"OFL-1.1"},tags:["workshop","credits"],credits:"prose",licenceFile:"assets/fonts/LICENSE-inter.txt",note:"The workshop's and the credits page's text."},{id:"font:jetbrains-mono",kind:"font",label:"JetBrains Mono",files:["assets/fonts/jetbrains-mono-latin-wght.woff2"],source:{site:"own-copy",title:"JetBrains Mono",author:"The JetBrains Mono Project Authors",licence:"OFL-1.1"},tags:["workshop","credits"],credits:"prose",licenceFile:"assets/fonts/LICENSE-jetbrains-mono.txt",note:"The workshop's numbers and code."},{id:"sound:portal-hum",kind:"sound",label:"Portal hum",files:["assets/sounds/hum.mp3"],source:{site:"freesound",title:"Magic Portal Hum",author:"Qvantor",url:"https://freesound.org/s/880775/",licence:"CC0-1.0"},changes:"loudness-normalised with ffmpeg",tags:["portal"],credits:"sounds",note:"The open portal's hum. With the whoosh, in place of the original day's own recorded portal sounds, which are not used or shipped here."},{id:"sound:portal-whoosh",kind:"sound",label:"Portal whoosh",files:["assets/sounds/whoosh.mp3"],source:{site:"freesound",title:"Ramon's Sexy Sub Drop 6000",author:"IV_Studios_666",url:"https://freesound.org/s/346316/",licence:"CC0-1.0"},changes:"loudness-normalised with ffmpeg",tags:["portal"],credits:"sounds",note:"Walking through a portal."},{id:"sound:steps",kind:"sound",label:"Footsteps",files:["assets/sounds/steps/dry-01.mp3","assets/sounds/steps/dry-02.mp3","assets/sounds/steps/dry-03.mp3","assets/sounds/steps/dry-04.mp3","assets/sounds/steps/dry-05.mp3","assets/sounds/steps/dry-06.mp3","assets/sounds/steps/dry-07.mp3","assets/sounds/steps/dry-08.mp3","assets/sounds/steps/dry-09.mp3","assets/sounds/steps/dry-10.mp3","assets/sounds/steps/dry-11.mp3","assets/sounds/steps/dry-12.mp3","assets/sounds/steps/grit-01.mp3","assets/sounds/steps/grit-02.mp3","assets/sounds/steps/grit-03.mp3","assets/sounds/steps/grit-04.mp3","assets/sounds/steps/grit-05.mp3","assets/sounds/steps/grit-06.mp3","assets/sounds/steps/grit-07.mp3","assets/sounds/steps/grit-08.mp3","assets/sounds/steps/wet-01.mp3","assets/sounds/steps/wet-02.mp3","assets/sounds/steps/wet-03.mp3","assets/sounds/steps/wet-04.mp3","assets/sounds/steps/wet-05.mp3","assets/sounds/steps/wet-06.mp3","assets/sounds/steps/wet-07.mp3","assets/sounds/steps/wet-08.mp3","assets/sounds/steps/wet-09.mp3","assets/sounds/steps/wet-10.mp3","assets/sounds/steps/wet-11.mp3","assets/sounds/steps/wet-12.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Footsteps over water puddle.",author:"felix.blume",url:"https://freesound.org/people/felix.blume/sounds/413933/",files:["assets/sounds/steps/wet-03.mp3","assets/sounds/steps/wet-05.mp3","assets/sounds/steps/wet-07.mp3","assets/sounds/steps/wet-09.mp3","assets/sounds/steps/wet-11.mp3"]},{title:"footsteps on surfaced road in boots",author:"Frigus_XIII",url:"https://freesound.org/people/Frigus_XIII/sounds/456428/",files:["assets/sounds/steps/dry-03.mp3"]},{title:"Footsteps Leather Concrete (male, leather sole on gritty concrete)",author:"Kinoton",url:"https://freesound.org/people/Kinoton/sounds/546827/",files:["assets/sounds/steps/grit-01.mp3","assets/sounds/steps/grit-02.mp3","assets/sounds/steps/grit-03.mp3","assets/sounds/steps/grit-04.mp3","assets/sounds/steps/grit-05.mp3","assets/sounds/steps/grit-06.mp3","assets/sounds/steps/grit-07.mp3","assets/sounds/steps/grit-08.mp3"]},{title:"Walking through puddle",author:"NachtmahrTV",url:"https://freesound.org/people/NachtmahrTV/sounds/553238/",files:["assets/sounds/steps/wet-04.mp3","assets/sounds/steps/wet-06.mp3","assets/sounds/steps/wet-08.mp3","assets/sounds/steps/wet-10.mp3","assets/sounds/steps/wet-12.mp3"]},{title:"Footsteps_Mountain_Boots_Rock_Walk_Sequence_Mono.wav",author:"Nox_Sound",url:"https://freesound.org/people/Nox_Sound/sounds/558472/",files:["assets/sounds/steps/dry-02.mp3","assets/sounds/steps/dry-06.mp3","assets/sounds/steps/dry-09.mp3","assets/sounds/steps/dry-12.mp3"]},{title:"Footsteps - Stone, Rock, Concrete, Cement",author:"SecureSubset",url:"https://freesound.org/people/SecureSubset/sounds/813622/",files:["assets/sounds/steps/dry-01.mp3","assets/sounds/steps/dry-05.mp3","assets/sounds/steps/dry-08.mp3","assets/sounds/steps/dry-11.mp3"]},{title:"Splashing Footsteps Shallow Water",author:"ChristopherJngs",url:"https://freesound.org/people/ChristopherJngs/sounds/861369/",files:["assets/sounds/steps/wet-02.mp3"]},{title:"Splashing Stomps Impacts Shallow Water",author:"ChristopherJngs",url:"https://freesound.org/people/ChristopherJngs/sounds/861370/",files:["assets/sounds/steps/wet-01.mp3"]},{title:"Footsteps on Old Concrete Slabs",author:"SiriusS19YT",url:"https://freesound.org/people/SiriusS19YT/sounds/868548/",files:["assets/sounds/steps/dry-04.mp3","assets/sounds/steps/dry-07.mp3","assets/sounds/steps/dry-10.mp3"]}]},changes:"the HQ MP3 previews were downloaded, single steps cut out, cleaned (high-pass, fades, tone matched across the set, loudness matched, slightly pitched down for weight) and re-encoded as mono MP3. dry: boot heel-and-toe on concrete and stone; grit: leather on gritty concrete, high-passed at 1.4 kHz, with a fast decay; wet: splashes in shallow water, high-passed at 110 Hz. Each file's cut: sounds/steps/CREDITS-steps.txt",tags:["player","footsteps"],credits:"sounds",note:"The player's footsteps (sound.ts): dry the step's body, grit the scuff layer, wet the splash over a dry step."},{id:"sound:breath",kind:"sound",label:"Breath and body",files:["assets/sounds/breath/soft-in-01.mp3","assets/sounds/breath/soft-in-02.mp3","assets/sounds/breath/soft-in-03.mp3","assets/sounds/breath/soft-in-04.mp3","assets/sounds/breath/soft-in-05.mp3","assets/sounds/breath/soft-out-01.mp3","assets/sounds/breath/soft-out-02.mp3","assets/sounds/breath/soft-out-03.mp3","assets/sounds/breath/soft-out-04.mp3","assets/sounds/breath/soft-out-05.mp3","assets/sounds/breath/heavy-in-01.mp3","assets/sounds/breath/heavy-in-02.mp3","assets/sounds/breath/heavy-in-03.mp3","assets/sounds/breath/heavy-in-04.mp3","assets/sounds/breath/heavy-in-05.mp3","assets/sounds/breath/heavy-out-01.mp3","assets/sounds/breath/heavy-out-02.mp3","assets/sounds/breath/heavy-out-03.mp3","assets/sounds/breath/heavy-out-04.mp3","assets/sounds/breath/heavy-out-05.mp3","assets/sounds/breath/deep-in-01.mp3","assets/sounds/breath/deep-in-02.mp3","assets/sounds/breath/deep-in-03.mp3","assets/sounds/breath/deep-out-01.mp3","assets/sounds/breath/deep-out-02.mp3","assets/sounds/breath/deep-out-03.mp3","assets/sounds/breath/grunt-01.mp3","assets/sounds/breath/grunt-02.mp3","assets/sounds/breath/grunt-03.mp3","assets/sounds/breath/grunt-04.mp3","assets/sounds/breath/cloth-01.mp3","assets/sounds/breath/cloth-02.mp3","assets/sounds/breath/cloth-03.mp3","assets/sounds/breath/cloth-04.mp3","assets/sounds/breath/cloth-05.mp3","assets/sounds/breath/cloth-06.mp3","assets/sounds/breath/cloth-07.mp3","assets/sounds/breath/cloth-08.mp3","assets/sounds/breath/knee-01.mp3","assets/sounds/breath/knee-02.mp3","assets/sounds/breath/knee-03.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Man breathing regularly then faster",author:"exe2be",url:"https://freesound.org/s/512741/",files:["assets/sounds/breath/soft-in-01.mp3","assets/sounds/breath/soft-in-02.mp3","assets/sounds/breath/soft-in-03.mp3","assets/sounds/breath/soft-in-04.mp3","assets/sounds/breath/soft-in-05.mp3","assets/sounds/breath/soft-out-01.mp3","assets/sounds/breath/soft-out-02.mp3","assets/sounds/breath/soft-out-03.mp3","assets/sounds/breath/soft-out-04.mp3","assets/sounds/breath/soft-out-05.mp3"]},{title:"Male_Breath_Fast_Loop_Stereo.wav",author:"Nox_Sound",url:"https://freesound.org/s/554907/",files:["assets/sounds/breath/heavy-in-01.mp3","assets/sounds/breath/heavy-in-02.mp3","assets/sounds/breath/heavy-in-03.mp3","assets/sounds/breath/heavy-in-04.mp3","assets/sounds/breath/heavy-in-05.mp3","assets/sounds/breath/heavy-out-01.mp3","assets/sounds/breath/heavy-out-02.mp3","assets/sounds/breath/heavy-out-03.mp3","assets/sounds/breath/heavy-out-04.mp3","assets/sounds/breath/heavy-out-05.mp3"]},{title:"Male Breathing Exhale Grunts.wav",author:"gtrempe",url:"https://freesound.org/s/444726/",files:["assets/sounds/breath/deep-in-01.mp3","assets/sounds/breath/deep-in-02.mp3","assets/sounds/breath/deep-in-03.mp3","assets/sounds/breath/deep-out-01.mp3","assets/sounds/breath/deep-out-02.mp3","assets/sounds/breath/deep-out-03.mp3","assets/sounds/breath/grunt-01.mp3","assets/sounds/breath/grunt-02.mp3","assets/sounds/breath/grunt-03.mp3","assets/sounds/breath/grunt-04.mp3"]},{title:"Clothes movements (walking foley)",author:"xkeril",url:"https://freesound.org/s/788342/",files:["assets/sounds/breath/cloth-01.mp3","assets/sounds/breath/cloth-02.mp3","assets/sounds/breath/cloth-03.mp3","assets/sounds/breath/cloth-04.mp3","assets/sounds/breath/cloth-05.mp3","assets/sounds/breath/cloth-06.mp3","assets/sounds/breath/cloth-07.mp3","assets/sounds/breath/cloth-08.mp3"]},{title:"Cracking joints.wav",author:"lucantunes",url:"https://freesound.org/s/390962/",files:["assets/sounds/breath/knee-01.mp3","assets/sounds/breath/knee-02.mp3","assets/sounds/breath/knee-03.mp3"]}]},changes:"single breaths, rustles and pops cut out with ffmpeg, high-passed, faded, levelled and re-encoded as mono MP3",tags:["player","breath"],credits:"sounds",note:"His breathing and his clothes (bodySound.ts)."},{id:"sound:wade",kind:"sound",label:"Wading",files:["assets/sounds/wade/wade-01.mp3","assets/sounds/wade/wade-02.mp3","assets/sounds/wade/wade-03.mp3","assets/sounds/wade/wade-04.mp3","assets/sounds/wade/wade-05.mp3","assets/sounds/wade/wade-06.mp3","assets/sounds/wade/wade-07.mp3","assets/sounds/wade/wade-08.mp3","assets/sounds/wade/wade-09.mp3","assets/sounds/wade/wade-10.mp3","assets/sounds/wade/wade-11.mp3","assets/sounds/wade/wade-12.mp3","assets/sounds/wade/wade-13.mp3","assets/sounds/wade/wade-14.mp3","assets/sounds/wade/wade-15.mp3","assets/sounds/wade/stir.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Wading in Shallow Water.wav",url:"https://freesound.org/s/342932/",files:["assets/sounds/wade/wade-01.mp3","assets/sounds/wade/wade-02.mp3","assets/sounds/wade/wade-03.mp3","assets/sounds/wade/wade-04.mp3","assets/sounds/wade/wade-05.mp3","assets/sounds/wade/wade-06.mp3","assets/sounds/wade/wade-07.mp3","assets/sounds/wade/wade-08.mp3","assets/sounds/wade/wade-09.mp3","assets/sounds/wade/wade-10.mp3","assets/sounds/wade/wade-11.mp3","assets/sounds/wade/wade-12.mp3","assets/sounds/wade/wade-13.mp3","assets/sounds/wade/wade-14.mp3","assets/sounds/wade/wade-15.mp3"]},{title:"Walking through water",url:"https://freesound.org/s/627004/",files:["assets/sounds/wade/stir.mp3"]}]},changes:"wade-01..15 cut, filtered and levelled; stir a loop cut from its recording",tags:["player","water"],credits:"sounds",note:"Wading in the side chamber's pool (sound.ts)."},{id:"sound:cistern-drips",kind:"sound",label:"Cistern drips",files:["assets/sounds/cistern/drip-01.mp3","assets/sounds/cistern/drip-02.mp3","assets/sounds/cistern/drip-03.mp3","assets/sounds/cistern/drip-04.mp3","assets/sounds/cistern/drip-05.mp3","assets/sounds/cistern/drip-06.mp3","assets/sounds/cistern/drip-07.mp3","assets/sounds/cistern/drip-08.mp3","assets/sounds/cistern/drip-09.mp3","assets/sounds/cistern/drip-10.mp3","assets/sounds/cistern/drip-11.mp3","assets/sounds/cistern/drip-12.mp3"],source:{site:"freesound",title:"Water Dripping in Cave.wav",url:"https://freesound.org/s/177958/",licence:"CC0-1.0"},changes:"cut, filtered and levelled",tags:["cistern"],credits:"sounds",note:"Drops falling into the pool, each placed where it falls (cisternSound.ts)."},{id:"sound:cistern-spout",kind:"sound",label:"Lion heads pouring",files:["assets/sounds/cistern/spout.mp3"],shipped:!1,source:{site:"freesound",title:"small fountain",url:"https://freesound.org/s/415027/",licence:"CC0-1.0"},changes:"cut, filtered, levelled and looped",tags:["cistern","retired"],credits:"sounds",note:"The lion heads pouring: gone from the room, not published (release/exclude.json)."},{id:"sound:cistern-fire",kind:"sound",label:"Brazier fire",files:["assets/sounds/cistern/fire.mp3"],shipped:!1,source:{site:"freesound",title:"Fire Crackling 01.wav",url:"https://freesound.org/s/181563/",licence:"CC0-1.0"},changes:"cut, filtered, levelled and looped",tags:["cistern","retired"],credits:"sounds",note:"The brazier: gone from the room, not published (release/exclude.json)."},{id:"sound:cistern-ambience",kind:"sound",label:"Cistern ambience",files:["assets/cistern/cistern_ambience.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Wind, window moan howl soft, very slow tonal shifts",author:"TRP",url:"https://freesound.org/s/713996/"},{title:"Water Dripping in Cave.wav",url:"https://freesound.org/s/177958/"},{title:"Fountain or water tap in monastery.wav",url:"https://freesound.org/s/442539/"},{title:"forest_ambience_steady_breeze_summer_sweden_leaves_light_wind",url:"https://freesound.org/s/460178/"}]},changes:"a 48 s loop: cut, filtered, levelled, crossfaded into a seamless loop and normalised to -27 LUFS (tools/cistern_amb.py)",tags:["cistern","ambience"],credits:"sounds",note:"The cistern's bed: wind through the doorway, leaves and a bird outside."},{id:"sound:stairhall-ambience",kind:"sound",label:"Stair Hall ambience",files:["assets/stairhall/stairhall_ambience.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"RoomTone2.wav",url:"https://freesound.org/s/482878/"},{title:"AMBLM wind interior howling stronger.wav",url:"https://freesound.org/s/202519/"},{title:"Droplets in a cave",url:"https://freesound.org/s/177031/"},{title:"Spring Birds 2019 (processed loop)",url:"https://freesound.org/s/471891/"}]},changes:"a 48 s loop (from CC0-only searches): cut, filtered, levelled, crossfaded into a seamless loop and normalised to -27 LUFS (tools/stairhall_amb.py)",tags:["stairhall","ambience"],credits:"sounds",note:"The Stair Hall's bed."},{id:"sound:discover",kind:"sound",label:"Finding the power",files:["assets/sounds/discover/clench_grip_704921.mp3","assets/sounds/discover/pulse_heartbeat_21409.mp3","assets/sounds/discover/clench_knuckles_449608.mp3","assets/sounds/discover/tremor_crackle_238597.mp3","assets/sounds/discover/burst_mirror_blast_814051.mp3","assets/sounds/discover/burst_sparkle_880771.mp3","assets/sounds/discover/glow_orb_hum_670641.mp3","assets/sounds/discover/glow_fireflies_875330.mp3","assets/sounds/discover/turn_cloth_19291.mp3","assets/sounds/discover/fade_power_down_169994.mp3","assets/sounds/discover/burst_cinematic_177242.mp3","assets/sounds/discover/burst_spell_814946.mp3","assets/sounds/discover/clench_bone_147993.mp3","assets/sounds/discover/clench_leather_704770.mp3","assets/sounds/discover/fade_apparition_532213.mp3","assets/sounds/discover/fade_power_down_159399.mp3","assets/sounds/discover/glow_gleam_chime_351408.mp3","assets/sounds/discover/pulse_focus_energy_519415.mp3","assets/sounds/discover/pulse_slomo_heart_250965.mp3","assets/sounds/discover/tremor_electric_187363.mp3","assets/sounds/discover/tremor_electricity_398274.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{label:"Gripping fist",url:"https://freesound.org/s/704921/",files:["assets/sounds/discover/clench_grip_704921.mp3"]},{label:"Heartbeat",url:"https://freesound.org/s/21409/",files:["assets/sounds/discover/pulse_heartbeat_21409.mp3"]},{label:"Knuckles cracking",url:"https://freesound.org/s/449608/",files:["assets/sounds/discover/clench_knuckles_449608.mp3"]},{label:"Light electric crackle",url:"https://freesound.org/s/238597/",files:["assets/sounds/discover/tremor_crackle_238597.mp3"]},{label:"Magical mirror blast",url:"https://freesound.org/s/814051/",files:["assets/sounds/discover/burst_mirror_blast_814051.mp3"]},{label:"Sparkle burst",url:"https://freesound.org/s/880771/",files:["assets/sounds/discover/burst_sparkle_880771.mp3"]},{label:"Humming magical orb",url:"https://freesound.org/s/670641/",files:["assets/sounds/discover/glow_orb_hum_670641.mp3"]},{label:"Magic fireflies",url:"https://freesound.org/s/875330/",files:["assets/sounds/discover/glow_fireflies_875330.mp3"]},{label:"Cloth rustle",url:"https://freesound.org/s/19291/",files:["assets/sounds/discover/turn_cloth_19291.mp3"]},{label:"Power down",url:"https://freesound.org/s/169994/",files:["assets/sounds/discover/fade_power_down_169994.mp3"]},{label:"Options board: burst cinematic",url:"https://freesound.org/s/177242/",files:["assets/sounds/discover/burst_cinematic_177242.mp3"]},{label:"Options board: burst spell",url:"https://freesound.org/s/814946/",files:["assets/sounds/discover/burst_spell_814946.mp3"]},{label:"Options board: clench bone",url:"https://freesound.org/s/147993/",files:["assets/sounds/discover/clench_bone_147993.mp3"]},{label:"Options board: clench leather",url:"https://freesound.org/s/704770/",files:["assets/sounds/discover/clench_leather_704770.mp3"]},{label:"Options board: fade apparition",url:"https://freesound.org/s/532213/",files:["assets/sounds/discover/fade_apparition_532213.mp3"]},{label:"Options board: fade power down",url:"https://freesound.org/s/159399/",files:["assets/sounds/discover/fade_power_down_159399.mp3"]},{label:"Options board: glow gleam chime",url:"https://freesound.org/s/351408/",files:["assets/sounds/discover/glow_gleam_chime_351408.mp3"]},{label:"Options board: pulse focus energy",url:"https://freesound.org/s/519415/",files:["assets/sounds/discover/pulse_focus_energy_519415.mp3"]},{label:"Options board: pulse slomo heart",url:"https://freesound.org/s/250965/",files:["assets/sounds/discover/pulse_slomo_heart_250965.mp3"]},{label:"Options board: tremor electric",url:"https://freesound.org/s/187363/",files:["assets/sounds/discover/tremor_electric_187363.mp3"]},{label:"Options board: tremor electricity",url:"https://freesound.org/s/398274/",files:["assets/sounds/discover/tremor_electricity_398274.mp3"]}]},tags:["story","power"],credits:"sounds",note:"The sound design under finding the power (moments.ts DISCOVER_SFX, WHAT_IS; swarm.tsx). The options board's are the other candidates, kept on the workshop's board."},{id:"sound:door",kind:"sound",label:"Stone doors",files:["assets/sounds/door/grind-open.mp3","assets/sounds/door/grind-shut.mp3","assets/sounds/door/slab-close.mp3"],source:{site:"freesound",title:"Stone Slab Door Grinding - Heavy Rock Scrape (Mono)",url:"https://freesound.org/s/844329/",licence:"CC0-1.0"},changes:"grind-open.mp3: 5.55-7.05 s; grind-shut.mp3: 6.05-6.75 s; both high-passed at 45 Hz, low-passed, faded and loudness-matched (-20 LUFS). slab-close.mp3 (the cistern's entry slab sliding shut, slowly): 4.95-8.80 s of the same recording, high-passed at 40 Hz, low-passed at 6.5 kHz, faded and loudness-normalised (-19 LUFS). The thud and the settling after it are synthesised",tags:["door"],credits:"sounds",note:"The Stair Hall's door and the cistern's entry slab (sound.ts)."},{id:"sound:knife",kind:"sound",label:"The found knife",files:["assets/sounds/knife/crouch-cloth.mp3","assets/sounds/knife/sleeve-turn.mp3","assets/sounds/knife/stow-rub.mp3","assets/sounds/knife/edge-ring.mp3","assets/sounds/knife/grab-scrape.mp3","assets/sounds/knife/knee-crack.mp3","assets/sounds/knife/blade-in.mp3","assets/sounds/knife/pocket-slide.mp3","assets/sounds/knife/lift-off.mp3","assets/sounds/knife/pat.mp3","assets/sounds/knife/pat-soft.mp3","assets/sounds/knife/breath-in.mp3","assets/sounds/knife/breath-out.mp3","assets/sounds/knife/thumb-rust.mp3","assets/sounds/knife/rust-tick.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Clothing rustles",author:"trettfilms",url:"https://freesound.org/s/128233/",files:["assets/sounds/knife/crouch-cloth.mp3","assets/sounds/knife/sleeve-turn.mp3"]},{title:"Rubbing against clothing.ogg",author:"qubodup",url:"https://freesound.org/s/172586/",files:["assets/sounds/knife/stow-rub.mp3"]},{title:"knife cling",author:"sgarrison2127",url:"https://freesound.org/s/178079/",files:["assets/sounds/knife/edge-ring.mp3"]},{title:"Scraping Stone",author:"dslrguide",url:"https://freesound.org/s/321488/",files:["assets/sounds/knife/grab-scrape.mp3"]},{title:"sfx_pukajuci klb_cracking joints-02.wav",author:"bajko",url:"https://freesound.org/s/387897/",files:["assets/sounds/knife/knee-crack.mp3"]},{title:"pulling out a sword or knife and putting it back",author:"JoeDoe22",url:"https://freesound.org/s/462579/",files:["assets/sounds/knife/blade-in.mp3"]},{title:"Clothing: Rustling 2 (Phone out of Pocket)",author:"Sheyvan",url:"https://freesound.org/s/476804/",files:["assets/sounds/knife/pocket-slide.mp3"]},{title:"knife_pick_up 01.wav",author:"ShadowSilhouette",url:"https://freesound.org/s/489756/",files:["assets/sounds/knife/lift-off.mp3"]},{title:"searching through pockets and patting self down.wav",author:"sidequesting",url:"https://freesound.org/s/540849/",files:["assets/sounds/knife/pat.mp3","assets/sounds/knife/pat-soft.mp3"]},{title:"Sigh - man - voice - breath in nose - breath out mouth",author:"ValentinPetiteau",url:"https://freesound.org/s/569568/",files:["assets/sounds/knife/breath-in.mp3","assets/sounds/knife/breath-out.mp3"]},{title:"metal_polyhedron_scrape.wav",author:"nellylongarms",url:"https://freesound.org/s/627523/",files:["assets/sounds/knife/thumb-rust.mp3"]},{title:"Small Metal or Stone Item",author:"qubodup",url:"https://freesound.org/s/743260/",files:["assets/sounds/knife/rust-tick.mp3"]}]},changes:"the HQ MP3 previews were cut, high- and low-passed, faded, levelled (each cut's loudest 100 ms at -22 dBFS RMS, peaks under -3 dBFS) and re-encoded as mono MP3. Each file's cut and use: sounds/knife/CREDITS-knife.txt",tags:["knife"],credits:"sounds",note:"The knife's pickup, inspection and put-away (moments.ts KNIFE_SFX)."},{id:"sound:knife-grip",kind:"sound",label:"The old knife's grip",files:["assets/sounds/knife/grip-squeak.mp3","assets/sounds/knife/grip-creak.mp3","assets/sounds/knife/grip-settle.mp3","assets/sounds/knife/weigh-catch.mp3"],shipped:!1,source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Rubber_squeaks.aif",author:"kbnevel",url:"https://freesound.org/s/119852/",files:["assets/sounds/knife/grip-squeak.mp3","assets/sounds/knife/grip-creak.mp3","assets/sounds/knife/grip-settle.mp3"]},{title:"patting metal.wav",author:"vestibule-door",url:"https://freesound.org/s/669712/",files:["assets/sounds/knife/weigh-catch.mp3"]}]},changes:"the HQ MP3 previews were cut, high- and low-passed, faded, levelled (each cut's loudest 100 ms at -22 dBFS RMS, peaks under -3 dBFS) and re-encoded as mono MP3. Each file's cut and use: sounds/knife/CREDITS-knife.txt",tags:["knife","retired"],credits:"sounds",note:"No longer used (the old knife's rubber grip); the files are kept in the working copy but not published (release/exclude.json)."},{id:"sound:cand",kind:"sound",label:"Candidate sounds (the workshop)",files:["assets/sounds/cand/hum_b.mp3","assets/sounds/cand/whoosh_a.mp3","assets/sounds/cand/teleport.mp3","assets/sounds/cand/fire_whoosh.mp3","assets/sounds/cand/chime.mp3","assets/sounds/cand/roomtone.mp3"],source:{site:"freesound",licence:"CC0-1.0",parts:[{title:"Forcefield Hum 2",author:"Zeraora",url:"https://freesound.org/s/812392/",files:["assets/sounds/cand/hum_b.mp3"]},{title:"Sliding Trailer Woosh",author:"qubodup",url:"https://freesound.org/s/171255/",files:["assets/sounds/cand/whoosh_a.mp3"]},{title:"Teleport",author:"LilMati",url:"https://freesound.org/s/441225/",files:["assets/sounds/cand/teleport.mp3"]},{title:"Basic Fire whoosh",author:"LookIMadeAThing",url:"https://freesound.org/s/260554/",files:["assets/sounds/cand/fire_whoosh.mp3"]},{title:"Shine Chime",author:"Qvantor",url:"https://freesound.org/s/879797/",files:["assets/sounds/cand/chime.mp3"]},{title:"room tone, big hall, heavy ventilation hum, extremely sparse people.wav",author:"be_a_hero_not_a_patriot",url:"https://freesound.org/s/509477/",files:["assets/sounds/cand/roomtone.mp3"]}]},changes:"loudness-normalised with ffmpeg",tags:["workshop","candidate"],credits:"sounds",note:"Candidate sounds on the workshop's sound board (tuner.tsx)."},{id:"voice:place",kind:"voice",label:"\u201CWhat is this place?\u201D",files:["assets/sounds/voice-place.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"What is this place?",tags:["voice"],credits:"voice",note:"The opening, 5.5 s in (intro.ts)."},{id:"voice:that",kind:"voice",label:"\u201C\u2026and what's that?\u201D",files:["assets/sounds/voice-that.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"\u2026and what's that?",tags:["voice"],credits:"voice",note:"The opening, as the controls come (intro.ts)."},{id:"voice:discover",kind:"voice",label:"\u201CUgh\u2026 ugh\u2026 what was that?\u201D",files:["assets/sounds/voice-discover.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"Ugh\u2026 ugh\u2026 what was that?",tags:["voice"],credits:"voice",note:"Finding the power, played in slices (moments.ts DISCOVER)."},{id:"voice:marvel",kind:"voice",label:"\u201COh\u2026 oh.\u201D",files:["assets/sounds/voice-marvel.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"Oh\u2026 oh.",tags:["voice"],credits:"voice",note:"The first hold of a portal (handsRig.tsx)."},{id:"voice:weird",kind:"voice",label:"\u201CHuh. \u2026 That's weird.\u201D",files:["assets/sounds/voice-weird.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"Huh. \u2026 That's weird.",tags:["voice"],credits:"voice",note:"When the doorway behind him is gone (the level's trigger t-weird)."},{id:"voice:whatis-a",kind:"voice",label:"\u201CWhat\u2026 is this\u2026?\u201D",files:["assets/sounds/voice-whatis-a.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"What\u2026 is this\u2026?",tags:["voice"],credits:"voice",note:`"What is this?" A, quiet wonder (moments.ts WHAT_IS; the workshop's choice).`},{id:"voice:whatis-b",kind:"voice",label:"\u201CWhat is this?\u201D",files:["assets/sounds/voice-whatis-b.mp3"],source:{site:"elevenlabs",url:"https://elevenlabs.io",licence:"LicenseRef-ElevenLabs-paid-plan",note:'AI-generated speech, made with ElevenLabs (https://elevenlabs.io), voice "James \u2013 Deep, Raspy and Grim", model eleven_v4, on a paid plan, which includes a commercial licence.'},transcript:"What is this?",tags:["voice"],credits:"voice",note:`"What is this?" B, the pull (moments.ts WHAT_IS; the workshop's choice).`},{id:"music:hall",kind:"music",label:"The Hall",files:[],module:"src/ours/audio.js",source:{site:"own",title:"The Hall",author:"Portals",licence:"MIT"},tags:["music"],credits:"prose",note:"Generative, written in code (audio.js PIECES). D aeolian. The original."},{id:"music:cistern",kind:"music",label:"The Cistern",files:[],module:"src/ours/audio.js",source:{site:"own",title:"The Cistern",author:"Portals",licence:"MIT"},tags:["music"],credits:"prose",note:"Generative, written in code (audio.js PIECES). B minor."},{id:"music:shrine",kind:"music",label:"Sunken Shrine",files:[],module:"src/ours/audio.js",source:{site:"own",title:"Sunken Shrine",author:"Portals",licence:"MIT"},tags:["music"],credits:"prose",note:"Generative, written in code (audio.js PIECES). F lydian."},{id:"clip:intro",kind:"clip",label:"Opening",files:[],module:"src/timeline/clips/intro.ts",source:{site:"own",title:"Opening",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:close",kind:"clip",label:"Portal close (Q)",files:[],module:"src/timeline/clips/close.ts",source:{site:"own",title:"Portal close (Q)",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:cast",kind:"clip",label:"Portal open / cast (Q)",files:[],module:"src/timeline/clips/cast.ts",source:{site:"own",title:"Portal open / cast (Q)",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:closeOpen",kind:"clip",label:"Close open portal",files:[],module:"src/timeline/clips/closeOpen.ts",source:{site:"own",title:"Close open portal",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:knifeAll",kind:"clip",label:"Knife: whole sequence",files:[],module:"src/timeline/clips/knife.ts",source:{site:"own",title:"Knife: whole sequence",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:knifePickup",kind:"clip",label:"Knife: pick it up",files:[],module:"src/timeline/clips/knife.ts",source:{site:"own",title:"Knife: pick it up",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:knifeInspect",kind:"clip",label:"Knife: look it over",files:[],module:"src/timeline/clips/knife.ts",source:{site:"own",title:"Knife: look it over",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."},{id:"clip:knifeStow",kind:"clip",label:"Knife: put it away",files:[],module:"src/timeline/clips/knife.ts",source:{site:"own",title:"Knife: put it away",author:"Portals",licence:"MIT"},tags:["animation"],credits:"prose",note:"A clip on the Animations page (src/timeline/clips); the Levels page's trigger picker lists them in this order."}]};var qr=Xr,ti=qr.entries,Ex=new Map(ti.map(s=>[s.id,s])),Ax=new Map(qr.aliases.map(s=>[s.from,s.to]));var $r=s=>s.replace(/^.*\//,"").replace(/\.(gltf\.json|gltf|glb)$/i,""),fu=new Map(ti.filter(s=>s.kind==="model").map(s=>[s.id,s])),_s=new Map;for(let s of ti)if(s.kind==="model")for(let e of s.files)_s.has($r(e))||_s.set($r(e),s);function pu(s){return typeof s!="string"||!s?null:s.startsWith("model:")?fu.get(s)??null:_s.get(s)??null}var mu=(s,e)=>[0,1,2,3,4,5,6,7].map(t=>[t&1?e[0]:s[0],t&2?e[1]:s[1],t&4?e[2]:s[2]]);function gu(s,e,t){let[n,i,r]=s;if(e){let[l,c]=e,[h,d]=[Math.cos(c),Math.sin(c)];[n,i]=[n*h-i*d,n*d+i*h];let[p,m]=[Math.cos(l),Math.sin(l)];[i,r]=[i*p-r*m,i*m+r*p]}let[o,a]=[Math.cos(t),Math.sin(t)];return[n*o+r*a,i,-n*a+r*o]}function xu(s){let e=[1/0,1/0,1/0],t=[-1/0,-1/0,-1/0];for(let n of s)for(let i=0;i<3;i++)e[i]=Math.min(e[i],n[i]),t[i]=Math.max(t[i],n[i]);return{min:e,max:t}}function yu(s,e,t=!0){if(!e?.size||!s.at)return null;let n=e.set&&e.parts?.length&&s.part!==void 0?e.parts[Math.min(s.part,e.parts.length-1)]:e.size;if(!(n[1]>0))return null;let i=s.height?s.height/n[1]:(s.across??1)/Math.max(n[0],n[2]),r={min:[-n[0]/2,0,-n[2]/2],max:[n[0]/2,n[1],n[2]/2]},o=t&&e.collision&&typeof e.collision=="object"?{min:e.collision.min,max:e.collision.max}:r,a=g=>xu(mu(g.min.map(_=>_*i),g.max.map(_=>_*i)).map(_=>gu(_,s.tip,s.yaw??0))),l=a(r),c=o===r?l:a(o),h=s.at,d=h[1]-l.min[1]-(s.sink??0),p=s.flush?h[2]-l.min[2]-.02:h[2],m=g=>Math.round(g*1e6)/1e6;return{min:[m(c.min[0]+h[0]),m(c.min[1]+d),m(c.min[2]+p)],max:[m(c.max[0]+h[0]),m(c.max[1]+d),m(c.max[2]+p)]}}function Yr(s){let e=s.kind;if(e!=="static"&&e!=="portals")return null;let t=s.params??{},n=pu(t.file)?.import;if(!n||n.collision==="none")return null;let i=yu(t,n);return i&&{...i,refuse:e!=="portals"}}var re=(s,e,t,n,i,r,o="block")=>({min:new L(Math.min(s,n),Math.min(e,i),Math.min(t,r)),max:new L(Math.max(s,n),Math.max(e,i),Math.max(t,r)),kind:o});function bs(s,e,t,n,i,r,o,a){let l=[],c=[...new Set([s,e,...o.flatMap(h=>[h[0],h[1]])])].filter(h=>h>=s&&h<=e).sort((h,d)=>h-d);for(let h=0;h<c.length-1;h++){let[d,p]=[c[h],c[h+1]],m=o.filter(_=>_[0]<p-1e-6&&_[1]>d+1e-6).sort((_,S)=>_[2]-S[2]),g=t;for(let _ of m)_[2]>g&&l.push(re(d,i,g,p,r,_[2],a)),g=Math.max(g,_[3]);g<n&&l.push(re(d,i,g,p,r,n,a))}return l}var ie=(s,e,t)=>typeof s[e]=="number"?s[e]:t,Dt=(s,e)=>Array.isArray(s[e])?s[e].filter(t=>typeof t=="number"):[],dt=(s,e,t)=>Array.isArray(s[e])&&s[e].length===2?s[e]:t,jr=(s,e,t)=>Array.isArray(s[e])&&s[e].length===3?s[e]:t,_u=(s,e)=>s.level.pieces.find(t=>t.id===e),bu=s=>s.kind==="block"||s.kind==="trim"||s.kind==="hidden"||s.kind==="floor"&&s.max.y<=.01;function vu(s,e){let t=s.params??{},n=t.bays;if(typeof n=="string"){let r=_u(e,n)?.params??{};return{at:Dt(r,"at"),half:ie(t,"half",ie(r,"half",.45))}}return{at:Array.isArray(n)?n:[],half:ie(t,"half",.45)}}var Mu={label:"Wall",about:"A wall with bays: cut at its pilasters' edges (its bays from a row of pilasters, or numbers), its top band under the cornice its own box.",expand(s,e){let t=s.kind??"wall",[n,i,r]=s.min,[o,a,l]=s.max,c=re(n,i,r,o,a,l,t),h=s.params??{},{at:d,half:p}=vu(s,e),m=c.max.x-c.min.x>c.max.z-c.min.z?0:2,g=[c];if(d.length){let E=c.min.getComponent(m),k=c.max.getComponent(m),V=d.flatMap(M=>[M-p,M+p]).filter(M=>M>E+.01&&M<k-.01).sort((M,D)=>M-D),P=[E,...V,k];g=P.slice(1).map((M,D)=>{let F=re(c.min.x,c.min.y,c.min.z,c.max.x,c.max.y,c.max.z,c.kind);return F.min.setComponent(m,P[D]),F.max.setComponent(m,M),F})}let _=typeof h.band=="number"?h.band:0,S=[];for(let E of g){if(s.floorAt!==void 0&&(E.floorAt=s.floorAt),S.push(E),!_)continue;let k=a-_;if(E.min.y>k-1||E.max.y-E.min.y<1)continue;let V=re(E.min.x,k,E.min.z,E.max.x,E.max.y,E.max.z,t);E.max.y=k,S.push(V)}return S},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"kind",label:"kind",type:"kind"},{at:"bays",label:"bays",type:"ref",refKit:"pilasters",axis:s=>typeof s.params?.bays=="string"?void 0:s.max[0]-s.min[0]>s.max[2]-s.min[2]?0:2,hint:"the row of pilasters it is cut round (or none)"},{at:"band",label:"band",type:"num",hint:"the band under the cornice, its own box (m, 0 none)"},{at:"floorAt",label:"floorAt",type:"num",axis:1,hint:"the floor a portal low on it sits on"}],make:s=>({kind:"wall",min:[s[0]-2,s[1],s[2]-.3],max:[s[0]+2,s[1]+4,s[2]+.3],floorAt:s[1],params:{band:0}}),palette:!0},Su={label:"Pilasters",about:"A row of pilasters up a wall's face, each a shaft, a base and a capital; the walls that name it are cut into bays round them.",expand(s){let e=s.params??{},t=ie(e,"axis",0)===2?2:0,n=ie(e,"face",0),i=ie(e,"inward",1),r=ie(e,"y0",0),o=ie(e,"top",4),a=ie(e,"half",.45),l=ie(e,"depth",.3),c=e.base??{},h=e.cap??{},d=[];for(let p of Dt(e,"at")){let m=n+i*l,g=t===0?re(p-a,r,n,p+a,o,m,"accent"):re(n,r,p-a,m,o,p+a,"accent"),_=(k,V,P,M)=>t===0?re(p-a-P,k,n,p+a+P,V,n+i*(l+M),"accent"):re(n,k,p-a-P,n+i*(l+M),V,p+a+P,"accent");s.floorAt!==void 0&&(g.floorAt=s.floorAt);let S=c.grow??.09,E=h.grow??.07;d.push(g,_(r,r+(c.h??.42),S,S),_(o-(h.h??.36),o,E,E))}return d},fields:[{at:"at",label:"middles",type:"nums",axis:s=>ie(s.params??{},"axis",0)===2?2:0,hint:"each pilaster's middle along the wall"},{at:"axis",label:"runs along",type:"axis"},{at:"face",label:"wall face",type:"num",axis:s=>ie(s.params??{},"axis",0)===2?0:2},{at:"inward",label:"into room",type:"num",hint:"+1 or -1"},{at:"y0",label:"stands at",type:"num",axis:1},{at:"top",label:"top",type:"num",axis:1},{at:"half",label:"half width",type:"num"},{at:"depth",label:"stands out",type:"num"},{at:"floorAt",label:"floorAt",type:"num",axis:1}],make:s=>({floorAt:s[1],params:{axis:0,face:s[2],inward:1,at:[s[0]-1.5,s[0],s[0]+1.5],y0:s[1],top:s[1]+4,half:.45,depth:.3}}),palette:!0},wu=(s,e)=>(Array.isArray(s.params?.holes)?s.params.holes:[]).flatMap(t=>{if(typeof t=="string"){let n=e.level.room.openings.find(i=>i.id===t);return n&&n.axis===1?[[n.u[0],n.u[1],n.v[0],n.v[1]]]:[]}return Array.isArray(t)&&t.length===4?[t]:[]}),Tu={label:"Slab with holes",about:"A slab (a roof, a floor) cut round its holes: the room's openings by name, so the sun comes down through each.",expand(s,e){let[t,n,i]=s.min,[r,o,a]=s.max;return bs(t,r,i,a,n,o,wu(s,e),s.kind??"wall")},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"kind",label:"kind",type:"kind"},{at:"holes",label:"holes",type:"holes",hint:"the openings (to the sky) it is cut round"}],make:s=>({kind:"wall",min:[s[0]-2,s[1]+3,s[2]-2],max:[s[0]+2,s[1]+3.6,s[2]+2],params:{holes:[]}}),palette:!0},Eu={label:"Cornice",about:"A moulding round the four walls of a room, under its roof.",expand(s){let[e,t,n]=s.min,[i,r,o]=s.max,a=ie(s.params??{},"depth",.24),l=s.kind??"trim";return[re(e,t,n,e+a,r,o,l),re(i-a,t,n,i,r,o,l),re(e,t,o-a,i,r,o,l),re(e,t,n,i,r,n+a,l)]},fields:[{at:"min",label:"min",type:"v3",axis:"xyz"},{at:"max",label:"max",type:"v3",axis:"xyz"},{at:"depth",label:"stands out",type:"num"}],make:s=>({kind:"trim",min:[s[0]-3,s[1]+3,s[2]-3],max:[s[0]+3,s[1]+3.26,s[2]+3],params:{depth:.24}}),palette:!1},Au={label:"Stair out",about:"Outside a doorway: its sill, a stair up to the ground beyond, cheek walls either side. Takes no portal.",expand(s){let e=s.params??{},t=jr(e,"pos",[0,0,0]),n=jr(e,"normal",[0,0,1]),i=ie(e,"width",2.6),r=ie(e,"height",3.6),o=ie(e,"wall",.6),a=ie(e,"sill",1.3),l=ie(e,"run",4.1),c=ie(e,"rise",2.4),h=ie(e,"steps",12),d=ie(e,"ground",16),p=[],[m,g,_]=t,S=n[2],E=m-i/2,k=m+i/2,V=g+r,P=(D,F)=>[_+S*D,_+S*F],M=(D,F,$,Q,oe,ae,ue)=>{let[pe,Me]=P($,ae),N=re(D,F,pe,Q,oe,Me,ue);N.refuse=!0,p.push(N)};M(E-.2,g-.5,o,k+.2,g,o+a,"accent");for(let D=0;D<h;D++)M(E-.2,g-.5,o+a+l*D/h,k+.2,g+c*(D+1)/h,o+a+l*(D+1)/h,"accent");M(E-3,g+c-.6,o+a+l,k+3,g+c,o+a+l+d,"accent");for(let[D,F]of[[E-.8,E-.2],[k+.2,k+.8]])M(D,g-.5,o,F,V+1.2,o+a+l*.5,"wall"),M(D,g-.5,o+a+l*.5,F,g+c+1.4,o+a+l+.4,"wall");return p},fields:[{at:"pos",label:"doorway",type:"v3",axis:"xyz",hint:"the middle of its floor line, on the wall's inner face"},{at:"normal",label:"out",type:"v3",hint:"out of the room: [0, 0, 1] south, [0, 0, -1] north"},{at:"width",label:"width",type:"num"},{at:"height",label:"height",type:"num"},{at:"steps",label:"steps",type:"num"},{at:"rise",label:"rise",type:"num"},{at:"run",label:"run",type:"num"}],make:s=>({params:{pos:[s[0],s[1],s[2]],normal:[0,0,1],width:2.6,height:3.6,sill:1.3,run:4.1,rise:2.4,steps:12,ground:16}}),palette:!0},Ru={label:"Gallery",about:"A deck along a wall on a row of piers, lintels under it, beams over it, a parapet along its edge.",expand(s){let e=s.params??{},[t,n]=dt(e,"x",[-5,5]),i=ie(e,"wall",-5),r=ie(e,"front",-3),o=ie(e,"deck",3.9),a=ie(e,"top",4.4),l=ie(e,"walk",0),c=ie(e,"roof",8),h=ie(e,"parapet",5.5),d=[re(t,o,i,n,a,r,"accent"),re(t,o-.4,r-.55,n,o,r,"accent")],p=Dt(e,"piers");for(let m of p){let g=re(m-.3,l,r-.6,m+.3,o-.4,r-.05,"accent");g.floorAt=s.floorAt??l,d.push(g,re(m-.4,l,r-.7,m+.4,l+.3,r+.05,"accent"))}for(let m of p)d.push(re(m-.22,o-.36,i,m+.22,o,r-.55,"accent"));for(let m of Dt(e,"beams"))d.push(re(m-.24,c-.55,i,m+.24,c,r,"accent"));return d.push(re(t,a,r-.35,n,h,r,"accent")),d},fields:[{at:"x",label:"from, to (x)",type:"pair",axis:0},{at:"wall",label:"wall (z)",type:"num",axis:2},{at:"front",label:"front (z)",type:"num",axis:2},{at:"piers",label:"piers (x)",type:"nums",axis:0},{at:"beams",label:"beams (x)",type:"nums",axis:0},{at:"walk",label:"floor",type:"num",axis:1},{at:"deck",label:"deck under",type:"num",axis:1},{at:"top",label:"deck top",type:"num",axis:1},{at:"parapet",label:"parapet top",type:"num",axis:1},{at:"roof",label:"roof",type:"num",axis:1}],make:s=>({params:{x:[s[0]-4,s[0]+4],wall:s[2]-2.8,front:s[2],deck:s[1]+3.2,top:s[1]+3.7,walk:s[1],piers:[s[0]-3,s[0],s[0]+3],beams:[],roof:s[1]+7,parapet:s[1]+4.8}}),palette:!0},Cu={label:"Arcade",about:"A row of heavy piers on bases (to the roof, or some under a lintel's cap).",expand(s){let e=s.params??{},[t,n]=dt(e,"x",[-.4,.4]),i=ie(e,"walk",0),r=ie(e,"top",4),o=e.low,a=[];for(let l of Dt(e,"piers")){let c=!o||l<o.from,h=re(t,i,l-.45,n,c?r:o.top,l+.45,"accent");h.floorAt=s.floorAt??i,a.push(h),a.push(re(t-.1,i,l-.55,n+.1,i+.38,l+.55,"accent")),c||a.push(re(t-.1,o.top,l-.55,n+.1,o.cap,l+.55,"accent"))}return a},fields:[{at:"x",label:"across (x)",type:"pair",axis:0},{at:"piers",label:"piers (z)",type:"nums",axis:2},{at:"walk",label:"floor",type:"num",axis:1},{at:"top",label:"top",type:"num",axis:1},{at:"low.from",label:"low from (z)",type:"num",axis:2,hint:"piers from here on stop under a cap"},{at:"low.top",label:"low top",type:"num",axis:1},{at:"low.cap",label:"cap top",type:"num",axis:1}],make:s=>({params:{x:[s[0]-.4,s[0]+.4],piers:[s[2]-2,s[2]+2],walk:s[1],top:s[1]+4}}),palette:!0},Pu={label:"Balcony",about:"A balcony on corbels high on a wall, a low parapet round it, a plinth on it (corbels and plinth take no portal).",expand(s){let e=s.params??{},[t,n]=dt(e,"x",[0,1.5]),[i,r]=dt(e,"z",[0,4]),o=ie(e,"top",4),a=[re(t,o-.4,i,n,o,r,"accent")];for(let l of Dt(e,"corbels"))a.push(re(t,o-1,l-.2,t+.7,o-.4,l+.2,"block"));return a.push(re(n-.2,o,i,n,o+.5,r,"accent"),re(t,o,i,n-.2,o+.5,i+.2,"accent"),re(t,o,r-.2,n-.2,o+.5,r,"accent")),typeof e.plinth=="number"&&a.push(re(t+.25,o,e.plinth-.3,t+.85,o+.55,e.plinth+.3,"block")),a},fields:[{at:"x",label:"x (wall, edge)",type:"pair",axis:0},{at:"z",label:"z",type:"pair",axis:2},{at:"top",label:"top",type:"num",axis:1},{at:"corbels",label:"corbels (z)",type:"nums",axis:2},{at:"plinth",label:"plinth (z)",type:"num",axis:2}],make:s=>({params:{x:[s[0]-.75,s[0]+.75],z:[s[2]-2,s[2]+2],top:s[1]+4,corbels:[s[2]-1.5,s[2],s[2]+1.5]}}),palette:!0},Iu={label:"Beam row",about:"Beams side by side under a ceiling, each a set width.",expand(s){let e=s.params??{},t=ie(e,"axis",2),[n,i]=dt(e,"across",[-2,2]),[r,o]=dt(e,"y",[3.4,4]),a=ie(e,"half",.26);return Dt(e,"at").map(l=>t===2?re(n,r,l-a,i,o,l+a,s.kind??"accent"):re(l-a,r,n,l+a,o,i,s.kind??"accent"))},fields:[{at:"at",label:"middles",type:"nums",axis:s=>ie(s.params??{},"axis",2)===2?2:0},{at:"axis",label:"row runs along",type:"axis"},{at:"across",label:"span",type:"pair",axis:s=>ie(s.params??{},"axis",2)===2?0:2},{at:"y",label:"bottom, top",type:"pair",axis:1},{at:"half",label:"half width",type:"num"}],make:s=>({kind:"accent",params:{axis:2,across:[s[0]-3,s[0]+3],y:[s[1]+3.4,s[1]+4],at:[s[2]-1.5,s[2],s[2]+1.5],half:.26}}),palette:!0},Lu={label:"Pier",about:"One pier on a base, standing on the floor.",expand(s){let e=s.params??{},[t,n]=dt(e,"at",[0,0]),[i,r]=dt(e,"size",[.8,.8]),[o,a]=dt(e,"y",[0,4]),l=re(t-i/2,o,n-r/2,t+i/2,a,n+r/2,s.kind??"accent");a-o>2&&(l.floorAt=s.floorAt??o);let c=[l],h=ie(e,"base",.1);return h>0&&c.push(re(t-i/2-h,o,n-r/2-h,t+i/2+h,o+.38,n+r/2+h,s.kind??"accent")),c},fields:[{at:"at",label:"middle (x, z)",type:"pair",axis:"xz"},{at:"size",label:"size (x, z)",type:"pair"},{at:"y",label:"bottom, top",type:"pair",axis:1},{at:"base",label:"base grows",type:"num"},{at:"kind",label:"kind",type:"kind"}],make:s=>({kind:"accent",params:{at:[s[0],s[2]],size:[.8,.8],y:[s[1],s[1]+4],base:.1}}),palette:!0},ku={label:"Prop",about:"A scanned thing in the room (a jar, a drum, a fallen stone): dressing unless its kind makes it solid.",expand:s=>{let e=Yr(s);if(!e)return[];let t=re(e.min[0],e.min[1],e.min[2],e.max[0],e.max[1],e.max[2],"hidden");return e.refuse&&(t.refuse=!0),[t]},fields:[{at:"at",label:"stands at",type:"v3",axis:"xyz"},{at:"file",label:"model",type:"text"},{at:"height",label:"height",type:"num"},{at:"across",label:"across",type:"num"},{at:"yaw",label:"turned",type:"num"},{at:"sink",label:"sunk",type:"num"},{at:"wet",label:"wet",type:"num"}],make:s=>({params:{file:"antique_ceramic_vase_01",height:.6,at:[s[0],s[1],s[2]],yaw:0,aged:{seed:11}}}),palette:!0},Jr={wall:Mu,pilasters:Su,slab:Tu,cornice:Eu,stair:Au,gallery:Ru,arcade:Cu,balcony:Pu,beams:Iu,pier:Lu,prop:ku},vs=s=>Object.prototype.hasOwnProperty.call(Jr,s),Kr=s=>vs(s.kit);function Zr(s,e){let n=Jr[s.kit].expand(s,e);for(let i of n)s.kit!=="stair"&&s.kit!=="prop"&&bu(i)&&(i.refuse=!0),s.refuse===!0?i.refuse=!0:s.refuse===!1&&delete i.refuse,s.seeThrough&&(i.seeThrough=!0);return n}var Qr={format:"portals-data",table:"style-cistern",version:1,rev:"a578f073",note:`The cistern style: a level that says style "cistern" gets this look (LEVELS.md "Styles"). Tuned on the Levels page's Style panel.`,data:{label:"Cistern",about:"Dark weathered ashlar, a wet flagged floor with standing water, sun through holes in the roof, dust in the shafts, drips and a long dark echo.",light:{sun:{colour:"#ffcf96",intensity:10,soft:.55},fill:{sky:"#8aa4b4",ground:"#5a4a36",intensity:.74},sky:{low:"#ffd6a2",high:"#88aedc",glow:2},shafts:{colour:"#ffd49a",strength:.95},air:{tint:"#5f6a5c",amount:.055},wind:.03,exposure:1.28,lamp:{colour:"#ffc890",intensity:8}},water:{puddleRoughness:.16,holeSoft:.35,holeDisc:!0,holeSky:{r:.17,g:.165,b:.15},ripples:.85,lampsInPuddles:!1},shafts:{endOnLanding:!0,clearNear:2.2,softSides:.45},dust:{beamsOnly:!0,lensDiscs:0,lensDim:.4,glints:0,inShade:0},sky:{clouds:.5,throughLeaf:.8},sound:{reverb:"cistern",sounds:[{id:"bed",kind:"zone",label:"The hall: its bed and echo",bed:"sound:cistern-ambience",gain:.4,group:"cisternBed",reverb:"cistern",wet:1,fade:2,priority:0,note:"Everywhere in the level (no box): the stereo bed under the placed sounds (wind through the doorway, birds far outside; no water) at 0.4, and the cistern's long dark echo. Was index.tsx's CisternEars."},{id:"drips",kind:"emitter",label:"Drops from the roof",under:{holes:["collapse","oculus"],weights:[.6,.4],land:"floor"},files:["sound:cistern-drips"],play:"random",interval:[.7,3.3],first:.8,again:{chance:.2,after:[.12,.42]},gain:[.16,.38],pitch:[.8,1.25],distance:{ref:1.2,rolloff:1.1,max:40},wet:.75,group:"drips",fade:2.5,note:"One drop at a time, only under the holes (most under the collapse, some through the oculus), landing in the water or on the wet walk; now and then a second just after. Was ours/cisternSound.ts."}]}},notes:{light:"Was the cistern's room light in levels/cistern.level.json (sun colour, fill, sky, shafts, air, wind, exposure); its sun's direction, bounce, lamps and shadow reach stay the level's.",water:"Were the cistern's branches in room.tsx: puddle roughness 0.16 (0.1 elsewhere), the holes' soft edge 0.35, a round disc, their sky times (0.17, 0.165, 0.15), drops under the holes 0.85, no lamps in the water.",shafts:"Were fx.tsx's: a beam ends on what it lands on, no dust within 2.2 m of the lens, soft sides 0.45 (0.12 elsewhere).",dust:"Were fx.tsx's motes: real dust only in the beams, no lens discs (0.05 elsewhere), lens discs at 0.4, no glints (8 elsewhere), no glow in shade (0.025 elsewhere).",sky:"Were room.tsx's: clouds 0.5, sun through the leaves 0.8.",sound:"The echo its sounds go into (29-portal/sound.ts reverbRoom), and the sounds of a level in the style that has none of its own (the cistern's drips and bed; the cistern's own file has them too)."}};function eo(s,e,t=""){return Ms({type:"object",fields:s},e,t)}function Ms(s,e,t){let n=t||"(the data)";switch(s.type){case"number":{if(typeof e!="number"||!isFinite(e))return[`${n}: a number, not ${JSON.stringify(e)}`];let i=[];return s.min!==void 0&&e<s.min&&i.push(`${n}: ${e} is under its minimum ${s.min}`),s.max!==void 0&&e>s.max&&i.push(`${n}: ${e} is over its maximum ${s.max}`),s.integer&&!Number.isInteger(e)&&i.push(`${n}: a whole number, not ${e}`),i}case"boolean":return typeof e=="boolean"?[]:[`${n}: true or false, not ${JSON.stringify(e)}`];case"string":return typeof e=="string"?[]:[`${n}: text, not ${JSON.stringify(e)}`];case"enum":return s.options.some(i=>i.value===e)?[]:[`${n}: one of ${s.options.map(i=>i.value).join(", ")}, not ${JSON.stringify(e)}`];case"json":return e===void 0?[`${n}: missing`]:[];case"list":{if(!Array.isArray(e))return[`${n}: a list, not ${JSON.stringify(e)?.slice(0,40)}`];let i=[];return s.minItems!==void 0&&e.length<s.minItems&&i.push(`${n}: at least ${s.minItems} items, has ${e.length}`),s.maxItems!==void 0&&e.length>s.maxItems&&i.push(`${n}: at most ${s.maxItems} items, has ${e.length}`),e.forEach((r,o)=>i.push(...Ms(s.of,r,Jt(t,o)))),i}case"object":{if(!e||typeof e!="object"||Array.isArray(e))return[`${n}: a group of fields, not ${JSON.stringify(e)?.slice(0,40)}`];let i=e,r=[];for(let[o,a]of Object.entries(s.fields)){if(i[o]===void 0){!a.optional&&!("default"in a&&a.default!==void 0)&&r.push(`${Jt(t,o)}: missing`);continue}r.push(...Ms(a,i[o],Jt(t,o)))}if(!s.open)for(let o of Object.keys(i))o in s.fields||r.push(`${Jt(t,o)}: not in the schema`);return r}}}var Jt=(s,e)=>s?`${s}.${e}`:String(e);function to(s,e){let t=(n,i)=>{for(let[r,o]of Object.entries(n))i[r]===void 0&&"default"in o&&o.default!==void 0&&(i[r]=o.default),o.type==="object"&&i[r]&&typeof i[r]=="object"&&t(o.fields,i[r]);return i};return t(s,e)}var Du="portals-data",Fu=s=>Object.is(s,-0)?"0":JSON.stringify(s);function Ss(s){if(typeof s=="number")return Fu(s);if(s===null||typeof s!="object")return JSON.stringify(s);if(Array.isArray(s))return"["+s.map(Ss).join(", ")+"]";let e=Object.keys(s).filter(t=>s[t]!==void 0);return e.length?"{ "+e.map(t=>`${JSON.stringify(t)}: ${Ss(s[t])}`).join(", ")+" }":"{}"}function ws(s,e=0,t=e){let n=Ss(s);if(n.length+t<=118||s===null||typeof s!="object")return n;let i=" ".repeat(e+2),r=" ".repeat(e);if(Array.isArray(s))return`[
`+s.map(l=>i+ws(l,e+2)).join(`,
`)+`
`+r+"]";let o=s;return`{
`+Object.keys(o).filter(l=>o[l]!==void 0).map(l=>`${i}${JSON.stringify(l)}: ${ws(o[l],e+2,e+4+JSON.stringify(l).length)}`).join(`,
`)+`
`+r+"}"}function Uu(s){let e=2166136261;for(let t=0;t<s.length;t++)e=Math.imul(e^s.charCodeAt(t),16777619);return(e>>>0).toString(16).padStart(8,"0")}var Ou=s=>Uu(ws(s));function Bu(s){let e=s;return!e||typeof e!="object"?"Not a data file":e.format!==Du?`Not a data file (format "${String(e.format)}")`:typeof e.table!="string"||typeof e.version!="number"||!e.data||typeof e.data!="object"?"A data file needs its table, version and data":null}var no=s=>s===void 0?s:JSON.parse(JSON.stringify(s));var zu=s=>!!s&&typeof s=="object"&&!Array.isArray(s);var io=new Map;var Vu=new WeakMap,so=s=>{if(s&&typeof s=="object"){Object.freeze(s);for(let e of Object.values(s))so(e)}return s},ro=(s,e,t)=>{if(zu(s)){Vu.set(s,{table:e,path:t});for(let[n,i]of Object.entries(s))ro(i,e,Jt(t,n))}};function oo(s,e){let t=e,n=[],i=Bu(t);i?n.push(i):(t.table!==s.id&&n.push(`the file is for "${t.table}", not "${s.id}"`),t.version!==s.version&&n.push(`version ${t.version}: this code reads version ${s.version}`));let r=to(s.schema,no(t?.data??{}));n.push(...eo(s.schema,r));let o=Ou(t?.data??{});t?.rev!==o&&n.push(`its rev says ${t?.rev}, its data is rev ${o} (edited by hand? tools/applyData --rehash)`);let a={...s,live:r,bundled:so(no(r)),rev:o,fileRev:t?.rev??"",note:t?.note,notes:t?.notes??{},problems:n};if(io.has(s.id))throw new Error(`Two tables called "${s.id}"`);return io.set(s.id,a),ro(a.live,s.id,""),a}var ve=(s,e,t,n,i,r)=>({type:"number",label:s,min:e,max:t,step:n,...i?{help:i}:{},...r?{unit:r}:{}}),St=(s,e)=>({type:"string",label:s,...e?{help:e}:{}}),We=(s,e,t)=>({type:"object",label:s,fields:e,...t?{help:t}:{}}),ao={label:{type:"string",label:"Name"},about:{type:"string",label:"What it looks like"},light:We("Light",{sun:We("Sun",{colour:St("Colour"),intensity:ve("Strength",0,40,.1),soft:ve("Shadow softness",0,3,.01)},"The sun's direction is the level's own (room.sun.dir: where its holes are)."),fill:We("Fill from the sky",{sky:St("From above"),ground:St("From below"),intensity:ve("Strength",0,4,.01)}),sky:We("Sky in the holes",{low:St("Low"),high:St("High"),glow:ve("Glow",0,6,.05)}),shafts:We("Shafts of sun",{colour:St("Colour"),strength:ve("Strength",0,3,.01)}),air:We("Air",{tint:St("Tint"),amount:ve("Haze",0,.3,.001)}),wind:ve("Draught in the plants",0,1,.005),exposure:ve("Exposure",.3,3,.01,"Kept with the light; the game's exposure is its post stack's (1.15) for now."),lamp:We("A new lamp",{colour:St("Colour"),intensity:ve("Strength",0,60,.1)},"What \u201C+ Lamp\u201D on the Levels page starts from.")}),water:We("Water",{puddleRoughness:ve("Puddle roughness",0,1,.01,"How sharp the reflections in the standing water are (lower is sharper)."),holeSoft:ve("Holes' edge in the water",0,1,.01,"How soft the sky seen through a hole is at its edges, in the water."),holeDisc:{type:"boolean",label:"Roof holes as a round disc of sky",help:"In the water, a hole in the roof is a soft round disc, not its square."},holeSky:We("The holes' sky in the water",{r:ve("Red",0,1,.005),g:ve("Green",0,1,.005),b:ve("Blue",0,1,.005)},"The sky seen in a puddle, times these: dim, so it reads as a pale smudge, not a glowing tile."),ripples:ve("Drops stirring the water under the holes",0,2,.01),lampsInPuddles:{type:"boolean",label:"Lamps seen in the puddles",help:"Off: the lamps stand for light off the sunlit stone, nothing to see in the water."}}),shafts:We("Shafts",{endOnLanding:{type:"boolean",label:"A shaft ends on what it lands on",help:"No lit haze under a deck or gallery."},clearNear:ve("Clear near the eye",0,6,.05,"No dust counted within this many metres of the lens.","m"),softSides:ve("Soft sides",0,2,.01)}),dust:We("Dust",{beamsOnly:{type:"boolean",label:"Real dust: only in the beams",help:"Seen almost only where it crosses a shaft, toward the sun; slower, softer, fewer."},lensDiscs:ve("Discs at the lens",0,.2,.005,"The share of motes drawn as soft discs near the lens."),lensDim:ve("Lens discs' brightness",0,2,.01),glints:ve("Glints",0,16,.1),inShade:ve("Glow in shade",0,.1,.001)}),sky:We("Sky",{clouds:ve("Clouds",0,1,.01),throughLeaf:ve("Sun through the leaves",0,1,.01)}),sound:We("Sound",{reverb:{type:"enum",label:"Echo",options:[{value:"cistern",label:"Cistern: long and dark"},{value:"hall",label:"Hall"}]},sounds:{type:"json",label:"Its sounds",help:'The placed sounds (emitters and zones, LEVELS.md "Sounds") of a level in this style that has none of its own; New level copies them into the new file.'}})},Hu=(s,e)=>({id:`style-${s}`,file:`data/styles/${s}.json`,label:`Style: ${e}`,page:"levels",version:1,schema:ao}),ni={cistern:oo(Hu("cistern","Cistern"),Qr)},Gu=s=>s&&Object.prototype.hasOwnProperty.call(ni,s)?ni[s]:null,ii=s=>!!s&&typeof s=="object"&&!Array.isArray(s);function lo(s,e){if(!e||!Object.keys(e).length)return s;let t={...s};for(let[n,i]of Object.entries(e))t[n]=ii(i)&&ii(t[n])?lo(t[n],i):i;return t}function co(s,e="look"){if(s===void 0)return[];if(!ii(s))return[`${e}: a group of the style's values`];let t=[],n=(i,r,o)=>{for(let[a,l]of Object.entries(i)){let c=r[a];c?c.type==="object"?ii(l)?n(l,c.fields,`${o}.${a}`):t.push(`${o}.${a}: a group`):c.type==="number"&&typeof l!="number"?t.push(`${o}.${a}: a number`):(c.type==="string"||c.type==="enum")&&typeof l!="string"?t.push(`${o}.${a}: text`):c.type==="boolean"&&typeof l!="boolean"&&t.push(`${o}.${a}: true or false`):t.push(`${o}.${a}: the style has no such value`)}};return n(s,ao,e),t}var Wu=new WeakMap;function uo(s,e,t){Wu.set(s,{style:e,look:t})}function ho(s){let e=Gu(s.style??s.room?.name);return e?lo(e.live,s.look):null}var Xu="portals-level",fo=Object.fromEntries(Object.entries(ni).map(([s,e])=>[s,{label:e.bundled.label,about:e.bundled.about}])),po=1,mo=["pairs","portalOnly","reach","noSoftlock","route"],qu=s=>s.kit==="box",pn=s=>new L(s[0],s[1],s[2]);function $u(s){let e={min:pn(s.min),max:pn(s.max),kind:s.kind};return s.refuse&&(e.refuse=!0),s.faces&&Object.keys(s.faces).length&&(e.faces={...s.faces}),s.seeThrough&&(e.seeThrough=!0),s.floorAt!==void 0&&(e.floorAt=s.floorAt),s.tag!==void 0&&(e.tag=s.tag),e}function mn(s,e){let t=[],n=[];for(let i of s.pieces){if(qu(i))t.push($u(i));else if(Kr(i)){let r=Zr(i,{level:s}),o=i.faces;if(o&&Object.keys(o).length)for(let a of r)a.faces={...o};t.push(...r)}else{let r=e[i.kit.slice(8)];if(!r)throw new Error(`level ${s.id}: no code for the piece kind "${i.kit}" (${i.id})`);r(t,i,s)}for(;n.length<t.length;)n.push(i.id)}return{boxes:t,owner:n}}function Kt(s,e){let t=ju(s).room,{boxes:n}=mn(s,e),i={name:t.name,label:s.label,style:s.style??t.name,boxes:n,inside:{min:pn(t.inside.min),max:pn(t.inside.max)},openings:t.openings.map(r=>({axis:r.axis,at:r.at,u:[r.u[0],r.u[1]],v:[r.v[0],r.v[1]]})),sun:{dir:pn(t.sun.dir).normalize(),colour:t.sun.colour,intensity:t.sun.intensity,soft:t.sun.soft},fill:{...t.fill},bounce:{pos:[...t.bounce.pos],colour:t.bounce.colour,intensity:t.bounce.intensity},lamps:t.lamps.map(r=>({pos:[r.pos[0],r.pos[1],r.pos[2]],colour:r.colour,intensity:r.intensity})),sconces:t.sconces.map(r=>({at:[...r.at],out:[...r.out]})),sky:{...t.sky},shafts:{...t.shafts},air:{...t.air},wind:t.wind,beds:t.beds.map(r=>({x:[...r.x],z:[...r.z],y:r.y})),trees:t.trees.map(r=>({...r})),exposure:t.exposure,start:{feet:[...t.start.feet],yaw:t.start.yaw}};return t.shadowReach!==void 0&&(i.shadowReach=t.shadowReach),uo(i,s.style,go(s)),i}var Yu=["fill","sky","shafts","air","wind","exposure"];function go(s){let e=s.room,t={};for(let r of Yu)e[r]!==void 0&&(t[r]=e[r]);let n=Object.fromEntries(Object.entries(e.sun??{}).filter(([r])=>r!=="dir"));if(Object.keys(n).length&&(t.sun=n),!Object.keys(t).length)return s.look;let i=s.look??{};return{...i,light:{...t,...i.light??{}}}}function ju(s){let e=ho({style:s.style,look:go(s),room:s.room});if(!e)return s;let t=s.room,n=e.light;return{...s,room:{...t,sun:{dir:t.sun.dir,colour:n.sun.colour,intensity:n.sun.intensity,soft:n.sun.soft},fill:{...n.fill},sky:{...n.sky},shafts:{...n.shafts},air:{...n.air},wind:n.wind,exposure:n.exposure}}}function xo(s){let e=s;if(!e||typeof e!="object"||Array.isArray(e))return"Not a level file";if(e.format!==Xu)return`Not a level file (format "${String(e.format)}")`;if(e.version!==po)return`Version ${String(e.version)}: this page reads ${po}`;if(typeof e.id!="string"||!Array.isArray(e.pieces)||!e.room)return"Not a level file (no id, room or pieces)";if(e.style!==void 0&&!Object.prototype.hasOwnProperty.call(fo,e.style))return`No style called "${String(e.style)}" (there is: ${Object.keys(fo).join(", ")})`;let t=co(e.look);if(t.length)return`Its look: ${t[0]}`;let n=Ju(e.sounds);if(n)return n;let i=Ku(e.plan);if(i)return i;let r=new Set;for(let o of e.pieces){if(!o||typeof o.id!="string"||typeof o.kit!="string")return"A piece without an id or kit";if(r.has(o.id))return`Two pieces called "${o.id}"`;if(r.add(o.id),o.kit!=="box"&&!o.kit.startsWith("special:")&&!vs(o.kit))return`Piece "${o.id}": no kit called "${o.kit}"`;if(o.kit==="box"||o.min&&o.max){let a=o,l=c=>Array.isArray(c)&&c.length===3&&c.every(h=>typeof h=="number"&&Number.isFinite(h));if(!l(a.min)||!l(a.max))return`Piece "${o.id}": min and max must be three numbers`;if(a.min.some((c,h)=>c>a.max[h]))return`Piece "${o.id}": min is past max`}}return null}var Ts=s=>Array.isArray(s)&&s.length===3&&s.every(e=>typeof e=="number"&&Number.isFinite(e)),Es=s=>Array.isArray(s)&&s.length===2&&s.every(e=>typeof e=="number"&&Number.isFinite(e))&&s[0]<=s[1];function Ju(s){if(s===void 0)return null;if(!Array.isArray(s))return"Its sounds: a list";let e=new Set;for(let t of s){if(!t||typeof t.id!="string")return"A sound without an id";if(e.has(t.id))return`Two sounds called "${t.id}"`;if(e.add(t.id),t.kind==="emitter"){if(!Array.isArray(t.files)||!t.files.length||!t.files.every(n=>typeof n=="string"))return`Sound "${t.id}": its files (sound: ids)`;if(!t.at==!t.under)return`Sound "${t.id}": a point (at) or under some holes (under), one of them`;if(t.at&&!Ts(t.at))return`Sound "${t.id}": at is three numbers`;if(t.under&&(!Array.isArray(t.under.holes)||!t.under.holes.length))return`Sound "${t.id}": under which holes`;if(t.play!=="loop"&&t.play!=="random")return`Sound "${t.id}": play is loop or random`;if(t.play==="random"&&!Es(t.interval))return`Sound "${t.id}": a random sound needs its interval (from, to)`;if(!Es(t.gain)||!Es(t.pitch))return`Sound "${t.id}": gain and pitch are ranges (from, to)`;if(!t.distance||!(t.distance.ref>0))return`Sound "${t.id}": its distance (ref, m)`;if(typeof t.group!="string")return`Sound "${t.id}": its mixer group`}else if(t.kind==="zone"){if(!t.min!=!t.max||t.min&&(!Ts(t.min)||!Ts(t.max)||t.min.some((n,i)=>n>t.max[i])))return`Sound "${t.id}": its box (min, max)`}else return`Sound "${t.id}": an emitter or a zone`}return null}function Ku(s){if(s===void 0)return null;let e=s;if(!e||typeof e!="object"||Array.isArray(e))return"Its plan: not an object";for(let n of["brief","beats","intended"])if(e[n]!==void 0&&!(Array.isArray(e[n])&&e[n].every(i=>typeof i=="string")))return`Its plan: ${n} is a list of lines`;if(e.intent===void 0)return null;if(!Array.isArray(e.intent))return"Its plan: intent is a list of checks";let t=new Set;for(let n of e.intent){if(!n||typeof n.id!="string"||typeof n.text!="string")return"Its plan: an intent check needs an id and its text";if(t.has(n.id))return`Its plan: two intent checks called "${n.id}"`;if(t.add(n.id),!mo.includes(n.kind))return`Its plan: ${n.id}: no intent check of kind "${String(n.kind)}" (there is: ${mo.join(", ")})`;if((n.kind==="portalOnly"||n.kind==="reach")&&!(Array.isArray(n.at)&&n.at.length===3&&n.at.every(i=>typeof i=="number")))return`Its plan: ${n.id} needs \`at\`, a place [x, y, z]`}return null}var yo={centre:[17.1,-.5],inradius:4.9,wallTop:4.6,courses:6,course:.5,altarTop:1.45,hole:1,walk:.7,roof:10.5,arch:{from:11,z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:2.6},As=s=>{let e=s?.params??{};return{...yo,...e,arch:{...yo.arch,...e.arch??{}}}},Rs=s=>{let e=s.room.sun.dir;return[e[0]/e[1],e[2]/e[1]]};function Cs(s,e){let t=s.inradius,n=[s.centre[0],s.centre[1]],i=s.wallTop,r=s.courses,o=s.course,a=i+r*o,l=s.altarTop,c=[e[0]*(a-l),e[1]*(a-l)],h=[n[0]+c[0],n[1]+c[1]],d=s.hole;return{centre:n,inradius:t,wallTop:i,courses:r,course:o,crown:a,oculus:[h[0]-d,h[0]+d,h[1]-d,h[1]+d],oculusCentre:h,oculusRadius:d,lean:c,pool:{x:[n[0]-2.7,n[0]+2.7],z:[n[1]-2.7,n[1]+2.7]},island:[n[0]-1.1,n[0]+1.1,n[1]-1.1,n[1]+1.1],altar:[n[0],l,n[1]],arch:{x:[s.arch.from,n[0]-t],z:[s.arch.z[0],s.arch.z[1]],y:[s.arch.y[0],s.arch.y[1]],spring:s.arch.spring,lintel:s.arch.lintel},stela:{x:[n[0]+t-.9,n[0]+t-.55],z:[n[1]-.55,n[1]+.55],height:s.stela}}}var Ee=.6,Zu=(s,e,t,n,i,r,o="block")=>({min:new L(Math.min(s,n),Math.min(e,i),Math.min(t,r)),max:new L(Math.max(s,n),Math.max(e,i),Math.max(t,r)),kind:o});function Qu(s,e,t,n){let[i,r]=e.centre,o=e.inradius,a=e.arch.x[0],l=($,Q,oe,ae,ue,pe,Me="hidden")=>{let N=Zu($,Q,oe,ae,ue,pe,Me);return N.refuse=!0,s.push(N),N},[c,h]=e.arch.x,[d,p]=e.arch.z;l(c,-Ee,d,h,t,p,"floor"),l(c,t,d,h,e.arch.spring,d+.04,"accent"),l(c,t,p-.04,h,e.arch.spring,p,"accent");let m=4,g=(e.arch.y[1]-e.arch.spring)/m,_=(p-d-.4)/2/m;for(let $=0;$<m;$++){let Q=e.arch.spring+$*g;l(c,Q,d,h,Q+g,d+_*($+1),"accent"),l(c,Q,p-_*($+1),h,Q+g,p,"accent")}let S=h-.02;l(c,e.arch.y[1],d,h,e.arch.y[1]+e.arch.lintel,p,"accent"),l(c,e.arch.y[1]+e.arch.lintel,d,a+Ee,n,p,"block"),l(a+Ee,e.arch.y[1]+e.arch.lintel,d,S,e.wallTop,p,"block"),l(c-.07,t,d-.32,c,e.arch.y[1],d,"accent"),l(c-.07,t,p,c,e.arch.y[1],p+.32,"accent"),l(c-.07,e.arch.y[1],d-.32,c,e.arch.y[1]+.32,p+.32,"accent"),l(a+Ee,0,d-Ee,S,e.wallTop,d,"block"),l(a+Ee,0,p,S,e.wallTop,p+Ee,"block");let E=[e.pool.x[0],e.pool.x[1],e.pool.z[0],e.pool.z[1]];s.push(...bs(i-o,i+o,r-o,r+o,-Ee,t,[E],"hidden").map($=>($.refuse=!0,$))),l(e.pool.x[0],-Ee,e.pool.z[0],e.pool.x[1],0,e.pool.z[1],"floor"),l(i-o-Ee,0,r-o,i-o,e.wallTop,d),l(i-o-Ee,0,p,i-o,e.wallTop,r+o),l(i+o,0,r-o-Ee,i+o+Ee,e.wallTop,r+o+Ee),l(i-o-Ee,0,r-o-Ee,i+o,e.wallTop,r-o),l(i-o-Ee,0,r+o,i+o,e.wallTop,r+o+Ee);let k=o*Math.tan(Math.PI/8),V=6;for(let[$,Q]of[[1,1],[1,-1],[-1,1],[-1,-1]])for(let oe=0;oe<V;oe++){let ae=k+(o-k)*oe/V,ue=k+(o-k)*(oe+1)/V,pe=o+k-(ae+ue)/2,[Me,N]=[i+$*ae,i+$*o].sort((ce,H)=>ce-H),[X,W]=[r+Q*pe,r+Q*o].sort((ce,H)=>ce-H);l(Me,0,X,N,e.wallTop,W)}let[P,M,D,F]=e.island;l(P,-Ee,D,M,t,F,"accent"),l(P-.45,0,r-.5,P,.35,r+.5,"accent"),l(e.pool.x[0],0,r-.8,e.pool.x[0]+.45,.35,r+.8,"accent"),l(i-.65,t,r-.4,i+.65,e.altar[1],r+.4),l(e.stela.x[0],t,e.stela.z[0],e.stela.x[1],t+e.stela.height,e.stela.z[1])}function _o(s,e,t){let n=As(e);Qu(s,Cs(n,Rs(t)),n.walk,n.roof)}var I=(s,e,t,n,i,r,o="block")=>({min:new L(Math.min(s,n),Math.min(e,i),Math.min(t,r)),max:new L(Math.max(s,n),Math.max(e,i),Math.max(t,r)),kind:o}),R=.6;function Ps(s,e,t,n,i=!0){let r=[I(-s-R,-R,-e-R,s+R,0,e+R,"floor")];if(i&&r.push(I(-s-R,t,-e-R,s+R,t+R,e+R,"wall")),r.push(I(-s-R,0,-e-R,-s,t,e+R,"wall"),I(-s,0,-e-R,s,t,-e,"wall"),I(-s,0,e,s,t,e+R,"wall")),!n.length)r.push(I(s,0,-e,s+R,t,e,"wall"));else{let o=Math.min(...n.map(c=>c.y0)),a=Math.max(...n.map(c=>c.y1));r.push(I(s,0,-e,s+R,o,e,"wall"),I(s,a,-e,s+R,t,e,"wall"));let l=-e;for(let c of n)c.y0>o&&r.push(I(s,o,c.z-c.w/2,s+R,c.y0,c.z+c.w/2,"wall")),c.y1<a&&r.push(I(s,c.y1,c.z-c.w/2,s+R,a,c.z+c.w/2,"wall")),r.push(I(s,o,l,s+R,a,c.z-c.w/2,"wall")),l=c.z+c.w/2;r.push(I(s,o,l,s+R,a,e,"wall"))}return r}var eh=(s,e)=>e.map(t=>({axis:0,at:s,u:[t.y0,t.y1],v:[t.z-t.w/2,t.z+t.w/2]}));function ft(s,e,t,n,i,r="accent",o=.14){let a=[I(s,0,e,t,i,e+o,r),I(s,0,n-o,t,i,n,r),I(s,0,e+o,s+o,i,n-o,r),I(t-o,0,e+o,t,i,n-o,r),I(s+o,0,e+o,t-o,i-.08,n-o,"soil")],l={x:[s+o,t-o],z:[e+o,n-o],y:i-.08};return{list:a,bed:l}}var th=()=>{let n=[-5.4,-1.8,1.8,5.4].map(a=>({z:a,w:1.1,y0:1.2,y1:6.6})),i=Ps(9,8,8,n);i.push(I(-9,3.7,-8,9,4,-4.4),I(-9,4,-4.62,9,5.05,-4.4),I(-4.35,0,-5.1,-3.65,3.7,-4.4),I(3.65,0,-5.1,4.35,3.7,-4.4),I(2.2,0,.6,4.6,.9,3),I(2.8,.9,1.1,4,1.7,2.5),I(-6.2,0,1.4,-3.6,.45,4.2),I(-7.4,0,-2.6,-5.6,2.4,-.8),I(-9,0,-8,-9+.06,.12,8,"trim"),I(-9,0,8-.06,9,.12,8,"trim"));for(let a of[-1.6,2.6])i.push(I(-9,0,a-.38,-9+.34,8,a+.38,"accent"));for(let a of[-4.8,4.8])i.push(I(a-.38,0,8-.34,a+.38,8,8,"accent"));for(let a of[-.2,4])i.push(I(-9,8-.7,a-.24,9,8,a+.24,"accent"));for(let a of[-4.5,0,4.5])i.push(I(a-.24,8-.7,-4.4,a+.24,8,8,"accent"));i.push(I(-9,3.55,-4.48,9,3.7,-4.3,"accent"));let r=ft(-9+.34,4.1,-7.1,7.6,.62),o=ft(7.6,-1,9,1,.5);return i.push(...r.list,...o.list),{name:"hall",label:"Hall",boxes:i,inside:{min:new L(-9,0,-8),max:new L(9,8,8)},openings:eh(9,n),sun:{dir:new L(1,.5,.22).normalize(),colour:"#ffb46e",intensity:7.5,soft:3},fill:{sky:"#b49c84",ground:"#8a6a50",intensity:.5},bounce:{pos:[0,2.8,-.5],colour:"#ffa860",intensity:45},lamps:[],sconces:[],sky:{low:"#ffb46a",high:"#7f9cd8",glow:3},shafts:{colour:"#ffb26b",strength:.95},air:{tint:"#b49a7c",amount:.07},wind:.35,beds:[r.bed,o.bed],trees:[],exposure:1.25,start:{feet:[0,0,6.5],yaw:0}}},nh=()=>{let n=[-4.6,0,4.6],i=n.map(c=>({z:c,w:2.4,y0:.7,y1:6})),r=Ps(10,8,7,i);r.push(I(-2.5,0,-1.6,3.5,3.4,-1.3),I(-2.6,3.4,-1.66,3.6,3.52,-1.24,"accent"),I(-7.5,0,2.5,-6.3,1.1,3.7),I(-7.5,0,-5.5,-6.3,.9,-4.3),I(5.8,0,4,6.8,1,5),I(-10,0,-8,10,.1,-8+.05,"trim"),I(-10,0,-8,-10+.05,.1,8,"trim"),I(-10,0,8-.05,10,.1,8,"trim"));let o=[];for(let c of n){r.push(I(10,.7,c-.07,10+R,6,c+.07,"trim"),I(10,4.3,c-1.2,10+R,4.44,c+1.2,"trim"),I(10-.22,.6,c-1.32,10,.7,c+1.32,"trim"));for(let[h,d]of[[c-1.2,c-.07],[c+.07,c+1.2]])for(let[p,m]of[[.7,4.3],[4.44,6]])o.push({axis:0,at:10,u:[p,m],v:[h,d]})}for(let c=-7.5;c<=7.5;c+=2.5)r.push(I(c-.13,7-.42,-8,c+.13,7,8,"accent"));let a=ft(-10,-8,-3.2,-8+.9,.45,"accent"),l=ft(5.4,-6.2,7.8,-3.8,.62,"accent");return r.push(...a.list,...l.list),{name:"gallery",label:"Gallery",boxes:r,inside:{min:new L(-10,0,-8),max:new L(10,7,8)},openings:o,sun:{dir:new L(1,.5,.6).normalize(),colour:"#fff0da",intensity:3.8,soft:2.5},fill:{sky:"#e8ecf2",ground:"#c9b8a2",intensity:1.15},bounce:{pos:[2,2.6,.5],colour:"#ffe2c0",intensity:32},lamps:[],sconces:[],sky:{low:"#fff4e4",high:"#b8d0f2",glow:2.6},shafts:{colour:"#fff0dc",strength:.55},air:{tint:"#e4e6ea",amount:.06},wind:.3,beds:[a.bed,l.bed],trees:[{x:6.6,z:-5,y:.54,size:.8,seed:11}],exposure:1.05,start:{feet:[0,0,6],yaw:.15}}},ih=()=>{let n=[I(-11-R,-R,-7-R,11+R,0,7+R,"floor"),I(-11-R,10,-7-R,11+R,10+R,-1.1,"wall"),I(-11-R,10,1.1,11+R,10+R,7+R,"wall"),I(-11-R,10,-1.1,-7,10+R,1.1,"wall"),I(7,10,-1.1,11+R,10+R,1.1,"wall"),I(-11-R,0,-7-R,-11,10,7+R,"wall"),I(11,0,-7-R,11+R,10,7+R,"wall"),I(-11,0,-7-R,11,10,-7,"wall"),I(-11,0,7,11,10,7+R,"wall")],i=[-6,-2,2,6];for(let c of i)for(let h of[-3.8,3.8])n.push(I(c-.45,0,h-.45,c+.45,10,h+.45)),n.push(I(c-.6,0,h-.6,c+.6,.55,h+.6,"accent"),I(c-.6,6.7,h-.6,c+.6,7.05,h+.6,"accent"));for(let c of[-3.8,3.8])n.push(I(-6.45,7.05,c-.42,6.45,7.75,c+.42,"accent"));n.push(I(-11,7.05,-7,-11+.18,7.4,7,"accent"),I(11-.18,7.05,-7,11,7.4,7,"accent"),I(-11,7.05,-7,11,7.4,-7+.18,"accent"),I(-11,7.05,7-.18,11,7.4,7,"accent"));let r=[-3.5,0,3.5];for(let c of r)n.push(I(c-.17,10-.45,-1.1,c+.17,10,1.1,"accent"));n.push(I(-1.6,0,-.9,1.6,.55,-.72,"accent"),I(-1.6,0,.72,1.6,.55,.9,"accent"),I(-1.6,0,-.72,-1.42,.55,.72,"accent"),I(1.42,0,-.72,1.6,.55,.72,"accent"),I(-1.42,0,-.72,1.42,.4,.72,"water")),n.push(I(-11,2.6,-4.3,-11+.25,3.1,-3.7,"glow"),I(11-.25,2.6,3.7,11,3.1,4.3,"glow")),n.push(I(-11,2.45,-4.4,-11+.32,2.6,-3.6,"accent"),I(11-.32,2.45,3.6,11,2.6,4.4,"accent"));let o=ft(-9.4,-7,-4.4,-7+.8,.42),a=ft(4.4,7-.8,9.4,7,.42);n.push(...o.list,...a.list);let l=[[-7,-3.67],[-3.33,-.17],[.17,3.33],[3.67,7]];return{name:"night",label:"Night",boxes:n,inside:{min:new L(-11,0,-7),max:new L(11,10,7)},openings:l.map(c=>({axis:1,at:10,u:c,v:[-1.1,1.1]})),sun:{dir:new L(.28,1,.12).normalize(),colour:"#8fb0ff",intensity:3.6,soft:2},fill:{sky:"#26366a",ground:"#1e1712",intensity:.5},bounce:{pos:[0,2.6,0],colour:"#7f9cff",intensity:14},lamps:[{pos:[-11+.6,2.85,-4],colour:"#ffa04a",intensity:30},{pos:[11-.6,2.85,4],colour:"#ffa04a",intensity:30}],sconces:[...[[-2,-3.8],[6,-3.8],[-6,3.8],[2,3.8],[6,3.8]].map(([c,h])=>({at:[c,2.45,h-Math.sign(h)*.456],out:[0,0,-Math.sign(h)]})),{at:[-11+.004,2.6,0],out:[1,0,0]},{at:[11-.004,2.6,0],out:[-1,0,0]}],sky:{low:"#1a2448",high:"#0a1024",glow:.6},shafts:{colour:"#9cb8ff",strength:1.2},air:{tint:"#2e3a5c",amount:.12},wind:.25,beds:[o.bed,a.bed],trees:[],exposure:1.35,start:{feet:[-8.5,0,4.6],yaw:-.95}}},sh=()=>{let n=Ps(12,9,7.5,[],!1);n.push(I(-12,0,-9,12,3.6,-5.6),I(-3,0,1,-1,4.2,3),I(4,0,-1.5,7.5,1.2,1.5),I(5,1.2,-.8,6.6,2,.8),I(-9,0,3,-6,.6,6),I(8.5,0,5,10.5,5.5,7)),n.push(I(-12,3.6,-5.8,12,3.78,-5.5,"accent"));for(let a of[-9,-3.5,2,7.5])n.push(I(a-.28,3.6,-6.4,a+.28,6.9,-5.84,"accent")),n.push(I(a-.1,6.9,-9,a+.1,7.15,-5.6));n.push(I(-12,6.9,-6.35,12,7.2,-5.9,"accent")),n.push(I(-12-R,7.5,-9-R,12+R,7.5+.35,-9+.25,"accent"),I(-12-R,7.5,9-.25,12+R,7.5+.35,9+R,"accent"),I(-12-R,7.5,-9,-12+.25,7.5+.35,9,"accent"),I(12-.25,7.5,-9,12+R,7.5+.35,9,"accent"));let i=ft(-8.2,-4.2,-4.8,-.8,.6,"accent",.22);n.push(...i.list,I(-6.72,.52,-2.72,-6.28,3,-2.28,"hidden"));let r=ft(-12,-5.6,-11,2.6,.4,"accent");n.push(...r.list,I(-11.68,.32,-1.68,-11.32,2.6,-1.32,"hidden"));let o=ft(4.6,3.9,7.4,6.7,.55,"accent",.2);return n.push(...o.list,I(5.78,.47,5.08,6.22,3,5.52,"hidden")),{name:"court",label:"Courtyard",boxes:n,inside:{min:new L(-12,0,-9),max:new L(12,7.5+20,9)},openings:[],sun:{dir:new L(-.7,.85,.3).normalize(),colour:"#ffefd6",intensity:7.5,soft:1.5},fill:{sky:"#b0c8ec",ground:"#d8a878",intensity:1.25},bounce:{pos:[0,2.6,1],colour:"#ffe4c8",intensity:18},lamps:[],sconces:[],sky:{low:"#d8ecff",high:"#3d7fe0",glow:1.5},shafts:{colour:"#ffffff",strength:0},air:{tint:"#d6e4f2",amount:.05},wind:1,beds:[i.bed,r.bed,o.bed],trees:[{x:-6.5,z:-2.5,y:.52,size:1.5,seed:3},{x:6,z:5.3,y:.47,size:1.35,seed:8},{x:-11.5,z:-1.5,y:.32,size:1,seed:5}],exposure:.95,start:{feet:[0,0,7.5],yaw:0}}};function si(s,e,t,n,i,r,o,a){let l=[],c=[...new Set([s,e,...o.flatMap(h=>[h[0],h[1]])])].filter(h=>h>=s&&h<=e).sort((h,d)=>h-d);for(let h=0;h<c.length-1;h++){let[d,p]=[c[h],c[h+1]],m=o.filter(_=>_[0]<p-1e-6&&_[1]>d+1e-6).sort((_,S)=>_[2]-S[2]),g=t;for(let _ of m)_[2]>g&&l.push(I(d,i,g,p,r,_[2],a)),g=Math.max(g,_[3]);g<n&&l.push(I(d,i,g,p,r,n,a))}return l}var nt={x:11,z:9.8,roof:10.5},rh=.875,ge=s=>Math.round(s*rh*100)/100,gn=(s,e,t,n,i)=>{let r=s+.22*(nt.roof-i),o=e+.34*(nt.roof-i);return[r-t,r+t,o-n,o+n].map(a=>Math.round(a*100)/100)},jx=(()=>{let e=[nt.x+1.2+4.9,-.5],t=4.6,n=6,i=.5,r=t+n*i,o=1.45,a=[.22,.34],l=[a[0]*(r-o),a[1]*(r-o)],c=[e[0]+l[0],e[1]+l[1]],h=1;return{centre:e,inradius:4.9,wallTop:t,courses:n,course:i,crown:r,oculus:[c[0]-h,c[0]+h,c[1]-h,c[1]+h],oculusCentre:c,oculusRadius:h,lean:l,pool:{x:[e[0]-2.7,e[0]+2.7],z:[e[1]-2.7,e[1]+2.7]},island:[e[0]-1.1,e[0]+1.1,e[1]-1.1,e[1]+1.1],altar:[e[0],o,e[1]],arch:{x:[nt.x,e[0]-4.9],z:[-1.5,.5],y:[.7,3.4],spring:2.4,lintel:.3},stela:{x:[e[0]+4.9-.9,e[0]+4.9-.55],z:[e[1]-.55,e[1]+.55],height:2.6}}})(),bo=(()=>{let s=ys;return Cs(As(s.pieces.find(e=>e.kit==="special:side-chamber")),Rs(s))})(),Jx={walk:.7,water:.45,pool:bo.pool,channel:{x:[0,0],z:[0,0]},side:bo,hall:{x:nt.x,z:nt.z},roof:nt.roof,oculus:gn(ge(-.2),ge(-2.4),1.2,1.2,.7),collapse:gn(ge(2.45),ge(1.88),.7,1.3,.7),lightHole:gn(ge(-4.9),ge(-7.3),.75,.65,.7),block:{x:[ge(-6.1)-.95,ge(-6.1)+.95],z:[ge(-6.9)-.7,ge(-6.9)+.7],top:3.2},lure:[ge(-.2),.7,ge(-2.4)],altar:[ge(-.2)+.2,.7,ge(-2.4)],gallery:{top:4.4,front:ge(-8),deck:3.9,piers:[-10.5,-7.5,-4.5,-1.5,1.5,4.5,7.5,10.5].map(ge)},door:{x:[ge(7.8)-1.3,ge(7.8)+1.3],y:[4.4,8]},galleryHole:gn(ge(7.8),ge(-10),1.4,.4,4.4),exit:{pos:[ge(7.8),4.4,-nt.z],normal:[0,0,-1],width:2.6,height:3.6},entry:{pos:[0,.7,nt.z],normal:[0,0,1],width:2.6,height:3.6},entrySkirt:ge(2.4)+.45+.09-.16,ledge:4.8,ledgeFrom:ge(3.05),shrine:{top:5.9,x:[-nt.x,ge(-10.9)],z:[ge(2),ge(7.3)]},shrineHole:gn(ge(-11.6),ge(4.6),.3,.3,5.9),piers:[-5.2,-1.4,3.6,8.6].map(ge),parapet:5.5};var oh=[th(),nh(),ih(),sh()];var pt={"side-chamber":_o},Kx=Kt(ys,pt),ah={walk:.7,water:.45,roof:8,nave:{x0:-9,x1:9,z0:-1,z1:6},arm:{x0:-3,x1:9,z0:-8,z1:-1},landing:{top:4.4,front:-5.6},door:{x0:2.6,x1:4.8,y0:4.4,y1:7.4},disc:{x:-3.2,z:.7,r:1.25},pool:[[-6.4,.6,-1,3.6],[.6,3,-.4,2.8],[-3.2,0,3.6,4.6],[-6,-4.6,3.6,4.4],[-3,3.6,-5.6,-1]],oculus:[-3.6,-1.9,.4,2.1],collapse:[5,8.6,-4,0],shrineHole:[-8.2,-7.4,-.6,.4],slab:[-5.3,-5,.7,3.6,-.3,1.7],panel:[-1.4,.6,4.5,7.4],altar:[-1.5,1.3,-.15],drums:[[-1.4,4.15,.45,.62],[-2.3,3.2,.47,.6],[-1.7,2.25,.4,.64]],tilt:[-6,-4.6,2.6,5.4,.3,1.15],head:[5.3,1.35,4.1],start:{feet:[-8.3,.7,4.6],yaw:-Math.PI/2}};var lh=()=>{let s=ah,e=s.walk,t=s.roof,{nave:n,arm:i,landing:r,door:o}=s,a=[],l=(M,D,F,$,Q,oe,ae,ue={})=>{let pe=I(M,D,F,$,Q,oe,ae);return ue.seeThrough&&(pe.seeThrough=!0),a.push(pe),pe};l(-9,-R,-8,9,0,6,"floor"),a.push(...si(n.x0,n.x1,n.z0,n.z1,-R,e,s.pool,"floor")),a.push(...si(i.x0,i.x1,r.front,i.z0+7,-R,e,s.pool,"floor")),l(-9-R,0,-8-R,i.x0,t+R,n.z0,"wall"),l(-9-R,0,n.z0,-9,t+R,3.8,"wall"),l(-9-R,0,5.4,-9,t+R,6+R,"wall"),l(-9-R,0,3.8,-9,e,5.4,"wall"),l(-9-R,2.9,3.8,-9,t+R,5.4,"wall"),l(9,0,-8-R,9+R,t+R,6+R,"wall"),l(-9,0,6,9,t+R,6+R,"wall"),l(i.x0,0,-8-R,o.x0,t,-8,"wall"),l(o.x1,0,-8-R,9,t,-8,"wall"),l(o.x0,0,-8-R,o.x1,o.y0,-8,"wall"),l(o.x0,o.y1,-8-R,o.x1,t,-8,"wall"),a.push(...si(i.x0,9+R,-8-R,n.z0,t,t+R,[s.collapse],"wall")),a.push(...si(-9-R,9+R,n.z0,6+R,t,t+R,[s.oculus,s.shrineHole],"wall")),l(-11.5,.1,3.8,-9,e,5.4,"floor"),l(-11.5,2.9,3.6,-9,3.5,5.6,"wall"),l(-11.5,e,3.4,-9,2.9,3.8,"wall"),l(-11.5,e,5.4,-9,2.9,5.8,"wall"),l(-12.1,0,3.4,-11.5,3.5,5.8,"wall"),l(o.x0-.6,3.8,-11.2,o.x1+.6,o.y0,-8-R,"wall"),l(o.x0-.6,o.y0,-11.2,o.x0,7.8,-8-R,"wall"),l(o.x1,o.y0,-11.2,o.x1+.6,7.8,-8-R,"wall"),l(o.x0-.6,o.y1,-11.2,o.x1+.6,7.8,-8-R,"wall"),l(o.x0-.2,t+R,-8-R,o.x1+.2,11,-8,"wall"),l(i.x0,0,-8,9,r.top,r.front,"block"),l(i.x0,r.top,r.front-.15,3.4,r.top+1,r.front,"hidden",{seeThrough:!0}),l(3.9,r.top,r.front-.14,4.02,r.top+.5,r.front-.02,"block"),l(s.panel[0],s.panel[2],-8,s.panel[1],s.panel[3],-7.94,"accent"),l(o.x0,o.y0,-8.45,o.x1,o.y1,-8.15,"hidden");for(let M of[-6.6,.4,6.4])l(M-.4,e,5.55,M+.4,t,6,"block");l(-3.45,e,-7,-3,t,-6.2,"block"),l(4.9,e,-1.45,5.7,t,-.65,"block"),l(-5.4,0,-.6,-1,e,2,"floor"),l(-1.8,e,-.5,-1.2,1.3,.2,"block"),l(s.slab[0],s.slab[2],s.slab[4],s.slab[1],s.slab[3],s.slab[5],"accent");for(let[M,D,F,$]of s.drums)l(M-F*.86,0,D-F*.86,M+F*.86,$,D+F*.86,"hidden");l(-1.2,.35,.85,3.6,.95,1.45,"block");{let[M,D,F,$,Q,oe]=s.tilt,ae=7;for(let ue=0;ue<ae;ue++){let pe=$-($-F)*(ue+1)/ae,Me=$-($-F)*ue/ae;l(M,0,pe,D,oe-(oe-Q)*ue/ae,Me,"hidden")}}l(4,e,2.8,6.6,1.3,5.4,"hidden"),l(4.6,1.3,3.3,6.2,2,5,"hidden"),l(6.8,e,1.6,8.2,1.05,3,"block"),l(7,e,.3,9,1.7,1.4,"hidden"),l(5.8,e,-1,7,1.4,.4,"hidden");for(let M=0;M<4;M++)l(7.2,e,-.6-M*.25,9,1.85+M*.05,-.35-M*.25,"block");l(6.4,e,-3.6,9,2.3,-1.6,"block"),l(6,e,-4.2,6.9,1.15,-3.6,"block"),l(3.8,e,-3,4.8,1,-2,"hidden"),l(-8.6,5.5,n.z0,-5.2,5.9,.6,"block"),l(-9,5.5,n.z0,-8.6,t,.6,"block"),l(-5.2,5.5,n.z0,-4.8,t,.6,"block"),l(-8.6,5.9,.45,-5.2,6.65,.6,"hidden",{seeThrough:!0});for(let M of[-8,-6.9,-5.8])l(M-.2,4.9,n.z0,M+.2,5.5,-.3,"block");l(-7.9,5.95,n.z0,-5.9,7.95,n.z0+.06,"accent"),l(-4.4,3,4.2,-2.6,3.4,6,"block"),l(-4.4,3.4,4.2,-2.6,4.3,4.35,"block"),l(-4.4,3.4,4.35,-4.25,t,6,"block"),l(-2.75,3.4,4.35,-2.6,t,6,"block"),l(-4.25,3.45,5.94,-2.75,5.85,6,"accent"),l(-4.25,5.85,5.9,-2.75,t,6,"block");for(let M of a)M.kind!=="accent"&&(M.refuse=!0);let[c,h,d,p]=s.oculus,[m,g,_,S]=s.collapse,[E,k,V,P]=s.shrineHole;return{name:"stairhall",label:"Stair Hall",boxes:a,inside:{min:new L(-9,0,-8),max:new L(9,t,6)},openings:[{axis:1,at:t,u:[c,h],v:[d,p]},{axis:1,at:t,u:[m,g],v:[_,S]},{axis:1,at:t,u:[E,k],v:[V,P]},{axis:2,at:-8,u:[o.x0,o.x1],v:[o.y0,o.y1]}],sun:{dir:new L(.06,1,.08).normalize(),colour:"#ffd8a0",intensity:10.5,soft:2},fill:{sky:"#6a8293",ground:"#40382e",intensity:.46},bounce:{pos:[-3.2,1.6,.7],colour:"#ffbd80",intensity:26},lamps:[{pos:[(o.x0+o.x1)/2,6,-7],colour:"#ffe2b0",intensity:0},{pos:[7.4,2.9,-2.2],colour:"#ffc480",intensity:22}],sconces:[],sky:{low:"#ffe4bc",high:"#8fb2dc",glow:2.2},shafts:{colour:"#ffd9a2",strength:1.1},air:{tint:"#5c6668",amount:.06},wind:.28,beds:[],trees:[],exposure:1.2,start:s.start,shadowReach:14.5}},Zx=lh(),fe={current:oh[0]};function vo(s,e,t=80){let n=null,i=fe.current.boxes;for(let r=0;r<i.length;r++){let o=i[r];if(o.seeThrough)continue;let a=-1/0,l=1/0,c=-1,h=0;for(let d=0;d<3;d++){let p=s.getComponent(d),m=e.getComponent(d),g=o.min.getComponent(d),_=o.max.getComponent(d);if(Math.abs(m)<1e-9){if(p<g||p>_){a=1/0;break}continue}let S=(g-p)/m,E=(_-p)/m,k=-1;S>E&&([S,E]=[E,S],k=1),S>a&&(a=S,c=d,h=k),l=Math.min(l,E)}if(!(a>l||a<0||a>t||c<0)&&(!n||a<n.distance)){let d=new L;d.setComponent(c,h),n={point:s.clone().addScaledVector(e,a),normal:d,distance:a,box:r}}}return n}function Mo(s){let e=fe.current.boxes[s.box],t=e.min.clone().max(fe.current.inside.min),n=e.max.clone().min(fe.current.inside.max);return{lo:t,hi:n}}var it=128,Le=new He(.66,1.08);var ch={min:.4,max:3.2},Eo=6,Ao=[{x:0,y:-.05,r:.32,k:90,wander:.06},{x:.1,y:.5,r:.25,k:38,wander:.14},{x:-.08,y:-.62,r:.27,k:48,wander:.12},{x:.34,y:-.22,r:.2,k:22,wander:.18},{x:-.33,y:.2,r:.2,k:26,wander:.18},{x:-.05,y:.86,r:.15,k:12,wander:.2}],ty=Math.sqrt(Ao.reduce((s,e)=>s+e.r*e.r,0));function Ro(s){return{index:s,state:"off",pos:new L,vel:new L,acc:new L,quat:new je,scale:0,scaleVel:0,size:1,sizeGoal:1,goal:null,box:-1,flightTime:0,rim:new Float32Array(it).fill(1),rimVel:new Float32Array(it),blobs:new Float32Array(Ao.flatMap(e=>[e.x,e.y,e.r])),blobVel:new Float32Array(Eo*2),energy:1,seed:s*17.3+4.1,right:new L(1,0,0),up:new L(0,1,0),normal:new L(0,0,1)}}var Co=s=>s^1,xn=s=>s.size*s.scale,So=new Re;function uh(s,e,t,n=new je){return So.makeBasis(s,e,t),n.setFromRotationMatrix(So)}function Is(s,e){let t=s.faces;if(t){let n=Math.abs(e.x)>.5?"x":Math.abs(e.y)>.5?"y":"z",i=t[(e.getComponent(n==="x"?0:n==="y"?1:2)>0?"+":"-")+n];if(i)return i==="refuses"}return!!s.refuse}function yn(s,e,t,n){if(Is(fe.current.boxes[s.box],s.normal))return null;let i=s.normal.clone(),r=Math.abs(i.y)<.5?new L(0,1,0):new L(e.x,0,e.z).normalize().multiplyScalar(i.y>0?1:-1);r.lengthSq()<.5&&r.set(0,0,-1);let o=new L().crossVectors(r,i).normalize();r.crossVectors(i,o).normalize();let{lo:a,hi:l}=Mo(s),c=fe.current.boxes[s.box].floorAt;c!==void 0&&Math.abs(i.y)<.5&&(a.y=Math.max(a.y,c));let h=s.point.clone(),d=.06;for(let S=0;S<3;S++){if(Math.abs(i.getComponent(S))>.5)continue;let E=(l.getComponent(S)-a.getComponent(S))/2-d;t=Math.min(t,E/Math.hypot(Le.x*o.getComponent(S),Le.y*r.getComponent(S)))}if(t<ch.min-1e-6)return null;let p=Le.x*t,m=Le.y*t;for(let S=0;S<3;S++){if(Math.abs(i.getComponent(S))>.5)continue;let E=Math.hypot(p*o.getComponent(S),m*r.getComponent(S))+d,k=a.getComponent(S)+E,V=l.getComponent(S)-E;if(k>V+1e-6)return null;h.setComponent(S,Math.min(V,Math.max(k,h.getComponent(S))))}let g=fe.current.boxes[s.box],_=g.floorAt??fe.current.inside.min.y;Math.abs(i.y)<.5&&g.min.y<=_+.01&&h.y-m<_+.7&&(h.y=_+m+d),h.addScaledVector(i,.012);for(let S of n)if(!(S.state!=="locked"||S.seamless)&&S.normal.dot(i)>.9&&S.pos.distanceTo(h)<Le.y*(S.size+t)*.8)return null;return{pos:h,quat:uh(o,r,i),box:s.box,size:t}}var ri={a:new L,v:new L,n:new L,d:new L};var ny={h:new L,r:new L,u:new L};function hh(s,e,t){let n=dh(s,e/Le.x,t/Le.y),i=Math.min(n,1);e/=i,t/=i;let r=0;for(let o=0;o<Eo;o++){let a=e-s.blobs[o*3],l=t-s.blobs[o*3+1],c=s.blobs[o*3+2];r+=c*c/(a*a+l*l+4e-4)}return 1/Math.sqrt(r)/Math.max(n,1)}var wt=Math.PI*2/it,iy=7.5/(wt*wt),sy=.0016/(wt*wt*wt*wt);var ry=.012/(wt*wt);var oy=new Float32Array(it),ay=new Float32Array(it);function dh(s,e,t){let i=(Math.atan2(t,e)+Math.PI)/(Math.PI*2)*it-.5,r=Math.floor(i),o=i-r,a=s.rim[(r+it)%it],l=s.rim[(r+1+it)%it];return a+(l-a)*o}function oi(s,e,t=new L){return ri.v.copy(e).sub(s.pos),t.set(ri.v.dot(s.right),ri.v.dot(s.up),ri.v.dot(s.normal))}function Po(s,e,t=1){let n=Math.max(xn(s),.001);return hh(s,e.x/n,e.y/n)<t}var fh=new Re().makeRotationY(Math.PI),wo=new Re,To=new Re,ph=new L(1,1,1),mh=new L;function Ls(s,e,t=new Re,n=!0){wo.compose(s.pos,s.quat,ph).invert();let i=n?e.size/Math.max(s.size,.001):1;return To.compose(e.pos,e.quat,mh.set(i,i,i)),t.copy(To).multiply(fh).multiply(wo)}var gh=.6000000000000001;function _n(s,e,t,n,i,r){let o=s.y,a=s.y,l=t.y-i,c=t.y+i,h=t.x*n.x+t.y*n.y+t.z*n.z;for(let d=0;d<r.length;d++){let p=r[d];if(p.max.y<=s.y||p.min.y>=s.y+e||s.x+.3<=p.min.x||s.x-.3>=p.max.x||s.z+.3<=p.min.z||s.z-.3>=p.max.z)continue;let m=Math.max(p.min.x*n.x,p.max.x*n.x)+Math.max(p.min.y*n.y,p.max.y*n.y)+Math.max(p.min.z*n.z,p.max.z*n.z)-h>=gh;p.max.y<=(m?t.y:l+.02)?a=Math.max(a,p.max.y+1e-4):p.min.y>=(m?t.y:c-.02)&&(o=Math.min(o,p.min.y-e-1e-4))}return a>s.y?a:o}function Io(s){let e=2166136261;for(let t=0;t<s.length;t++)e=Math.imul(e^s.charCodeAt(t),16777619);return(e>>>0).toString(16).padStart(8,"0").slice(0,6)}var Tt=(s,e,t)=>new L(s,e,t),Et=s=>[+s.x.toFixed(3),+s.y.toFixed(3),+s.z.toFixed(3)],Rt=(s,e)=>Math.atan2(-(e.x-s.x),-(e.z-s.z)),Lo=1/60;function Ft(s={}){let e=s.tracing!==!1,t=Array.from({length:s.count??4},(N,X)=>Ro(X)),n=N=>t[Co(N.index)],i={feet:Tt(0,0,0),vel:Tt(0,0,0),grounded:!1,yaw:0},r={walk:[],throws:[],marks:[],seg:null,frameN:0},o={portals:t,partner:n,state:i,tr:r,tracing:e,passes:0,near:s.near},a=()=>{e&&(r.seg=[Et(i.feet)],r.walk.push(r.seg))},l=()=>{e&&(r.seg?r.frameN++%4===0&&r.seg.push(Et(i.feet)):a())},c=()=>{r.throws=[],r.walk=[],r.marks=[],r.seg=null};function h(N,X,W,ce=1.6){let H=t[N],le=W.clone().sub(X).normalize(),K=pe(X,le),j=t.filter(G=>G!==H&&G.state==="locked"),ye=K?yn(K,le,ce,j):null;if(!K||!ye){let G=K?`refused (box ${K.box}, ${fe.current.boxes[K.box].kind})`:"no hit";return e&&r.throws.push({index:N,from:Et(X),at:Et(K?K.point:W),ok:!1,box:K?.box,why:G}),{ok:!1,why:G}}return H.pos.copy(ye.pos),H.quat.copy(ye.quat),H.box=ye.box,H.size=H.sizeGoal=ye.size,H.scale=1,H.state="locked",H.right.set(1,0,0).applyQuaternion(H.quat),H.up.set(0,1,0).applyQuaternion(H.quat),H.normal.set(0,0,1).applyQuaternion(H.quat),e&&r.throws.push({index:N,from:Et(X),at:Et(W),ok:!0,pos:Et(H.pos),normal:Et(H.normal),size:H.size,box:K.box}),{ok:!0,box:K.box,kind:fe.current.boxes[K.box].kind,pos:H.pos.toArray().map(G=>+G.toFixed(2)),size:+H.size.toFixed(2),normal:H.normal.toArray().map(G=>+G.toFixed(2))}}let d=Tt(0,0,0),p=Tt(0,0,0),m=(N,X)=>{let W=Le.x*xn(N),ce=Le.y*xn(N);return Po(N,X,1.35)?!0:Math.abs(N.normal.y)>.5?Math.hypot(X.x/(W+.3),X.y/(ce+.3))<1.1:Math.abs(X.x)<W*1.05+.3&&X.y>-ce-.7&&X.y<ce+.5},g=(N,X=i.feet.y,W=!1)=>{let ce=fe.current.boxes[N];for(let H of t)if(!(H.state!=="locked"||n(H).state!=="locked")&&!(W&&Math.abs(H.normal.y)<.5)&&(d.copy(i.feet).y+=1.75/2,oi(H,d,p),!(p.z>1.2||p.z<-.6)&&m(H,p)&&(H.box===N||Math.abs(H.normal.y)<.5&&p.z<.9&&ce.max.y>X+.02)))return!0;return!1},_=(N,X,W,ce,H,le,K,j)=>{if(K[0]<=X.min.x||le[0]>=X.max.x||K[1]<=X.min.y||le[1]>=X.max.y||K[2]<=X.min.z||le[2]>=X.max.z||g(N,H))return;let ye=X.max.y-i.feet.y;if(W!==1&&ye>0&&ye<=.36){i.feet.y=X.max.y+1e-4,le[1]=i.feet.y,K[1]=i.feet.y+1.75;return}if(W!==1&&ye>.36){let Z=i.feet.getComponent(W);if(i.feet.setComponent(W,j),g(N,i.feet.y,!0)){i.vel.setComponent(W,0),le[W]=j-.3,K[W]=j+.3;return}i.feet.setComponent(W,Z)}let G=W===1?0:.3,B=W===1?1.75:.3;ce>0?i.feet.setComponent(W,X.min.getComponent(W)-B-1e-4):(i.feet.setComponent(W,X.max.getComponent(W)+G+1e-4),W===1&&(i.grounded=!0)),i.vel.setComponent(W,0),le[W]=i.feet.getComponent(W)-(W===1?0:.3),K[W]=i.feet.getComponent(W)+(W===1?1.75:.3)},S=(N,X)=>{if(X===0)return;let W=N===1?Math.max(i.feet.y,i.feet.y+X):i.feet.y,ce=i.feet.getComponent(N);i.feet.setComponent(N,ce+X);let H=[i.feet.x-.3,i.feet.y,i.feet.z-.3],le=[i.feet.x+.3,i.feet.y+1.75,i.feet.z+.3],K=fe.current.boxes;if(o.near){let j=o.near(H,[le[0],le[1]+.36,le[2]]);for(let ye=0;ye<j.length;ye++)_(j[ye],K[j[ye]],N,X,W,H,le,ce)}else for(let j=0;j<K.length;j++)_(j,K[j],N,X,W,H,le,ce)},E=Tt(0,0,0),k=Tt(0,0,0),V=new Re,P=new Re,M=new J,D=Tt(0,0,0);function F(N,X,W,ce,H=!1){let le=Math.sin(i.yaw),K=Math.cos(i.yaw),j=D.set(-le*X+K*W,0,-K*X-le*W);j.lengthSq()>1&&j.normalize(),j.multiplyScalar(ce?7:4.2);let ye=i.grounded?1-Math.exp(-N*14):1-Math.exp(-N*(j.lengthSq()>0?1.2:.05));i.vel.x+=(j.x-i.vel.x)*ye,i.vel.z+=(j.z-i.vel.z)*ye,i.grounded&&H&&(i.vel.y=6.6,i.grounded=!1),i.vel.y-=13.5*N,E.copy(i.feet).y+=1.75/2,i.grounded=!1,S(0,i.vel.x*N),S(2,i.vel.z*N),S(1,i.vel.y*N),k.copy(i.feet).y+=1.75/2;for(let G of t){if(G.state!=="locked")continue;let B=n(G);if(B.state!=="locked")continue;let Z=oi(G,E),st=oi(G,k);if(!(Z.z>=.04&&st.z<.04))continue;let Ut=(Z.z-.04)/Math.max(Z.z-st.z,1e-6),wn=Z.clone().lerp(st,Ut);if(!m(G,wn))continue;Ls(G,B,V),Ls(G,B,P,!1),M.setFromMatrix4(P);let Ie=k.clone().applyMatrix4(V).addScaledVector(B.normal,.12);i.vel.applyMatrix3(M);let Fe=i.vel.dot(B.normal);Fe<2.2&&i.vel.addScaledVector(B.normal,2.2-Fe);let rt=Tt(-Math.sin(i.yaw),0,-Math.cos(i.yaw)).applyMatrix3(M).normalize();return Math.hypot(rt.x,rt.z)>.1&&(i.yaw=Math.atan2(-rt.x,-rt.z)),i.feet.copy(Ie).y-=1.75/2,i.feet.y<fe.current.inside.min.y&&Math.abs(B.normal.y)<.5&&(i.feet.y=fe.current.inside.min.y),!G.seamless&&Math.abs(B.normal.y)<.5&&(i.feet.y=_n(i.feet,1.75,B.pos,B.normal,Le.y*xn(B),fe.current.boxes)),i.grounded=!1,o.passes++,a(),G.index}return-1}function $(N,X,W){for(let ce=0;ce<N;ce+=Lo){let H=X(ce);if(H.yaw!==void 0&&(i.yaw=H.yaw),F(Lo,H.ahead??0,H.side??0,!!H.run,!!H.jump),l(),W?.())return ce}return N}let Q=()=>$(1.5,()=>({})),oe=()=>t.forEach(N=>N.state="off"),ae=()=>i.feet.toArray().map(N=>+N.toFixed(2)),ue=(N,X,W)=>{i.feet.set(N,X,W),i.vel.set(0,0,0),a(),Q()},pe=vo;return Object.assign(o,{newSeg:a,note:l,clearTrace:c,throwPortal:h,overOpening:m,passing:g,moveAxis:S,step:F,run:$,settle:Q,reset:oe,where:ae,put:ue,useRaycast:N=>pe=N})}var ks=1;var hi=4;var ko=16,xh=s=>s.checks??[];function Mn(s){let e=s.spots??{},n=(s.links??[]).find(o=>typeof o.top=="string")?.top??"exit",i=e[n];if(i&&Array.isArray(i.pos))return i;let r=s.pieces.find(o=>o.id===n);return r?.params&&Array.isArray(r.params.pos)?r.params:null}function Ns(s,e,t,n,i=.15){let r=Math.hypot(s.normal[0],s.normal[2])||1,o=s.normal[0]/r,a=s.normal[2]/r,l=e-s.pos[0],c=n-s.pos[2],h=l*o+c*a;return h>i&&h<3&&Math.abs(-l*a+c*o)<s.width/2&&Math.abs(t-s.pos[1])<.6}function Ds(s){let e=[];try{e=mn(s,pt).boxes.map(t=>{let n=t.faces;return[t.min.x,t.min.y,t.min.z,t.max.x,t.max.y,t.max.z,t.refuse?1:0,n?JSON.stringify(n):"",t.floorAt??"",t.seeThrough?1:0,t.tag??"",t.kind].join(",")})}catch{e=["(does not build)"]}return Io(e.join(`
`)+"|"+JSON.stringify(s.room.start)+JSON.stringify(s.room.inside)+JSON.stringify(Mn(s)))}var ui=(s,e)=>({t:s.path[e*5],x:s.path[e*5+1],y:s.path[e*5+2],z:s.path[e*5+3],f:s.path[e*5+4]}),vn=s=>[+s.x.toFixed(2),+s.y.toFixed(2),+s.z.toFixed(2)];function No(s,e,t){let n=fe.current;fe.current=e;try{return t.kind==="throw"?yh(s,t):_h(s,e,t)}finally{fe.current=n}}function Do(s,e){return xh(s).map(t=>No(s,e,t))}function Fo(s,e){return{id:e.id,name:e.name,kind:e.kind,by:e.by,current:e.rev===Ds(s)}}function yh(s,e){let t=Ft({tracing:!0}),n=t.throwPortal(0,new L(...e.eye),new L(...e.at),e.size),i=n.size??0,r=e.expect==="lands"?n.ok&&i>=(e.minSize??0)-.001&&i<=(e.maxSize??1/0)+.001:!n.ok,o=n.ok?`landed, size ${i.toFixed(2)}${n.pos?" at "+n.pos.join(","):""}`:n.why??"refused";return r=!!r,{...Fo(s,e),ok:r,detail:o,trace:{walk:[],throws:t.tr.throws}}}function _h(s,e,t){let n=Ft({tracing:!0,count:8}),i=n.state,r=Math.floor(t.path.length/5),o=t.goal==="exit"?Mn(s):null,a=t.goal==="exit"?null:t.goal,l=()=>o?Ns(o,i.feet.x,i.feet.y,i.feet.z):!!a&&i.feet.x>=a.min[0]&&i.feet.x<=a.max[0]&&i.feet.y>=a.min[1]-.05&&i.feet.y<=a.max[1]&&i.feet.z>=a.min[2]&&i.feet.z<=a.max[2],c=t.expect??"reach",h=(P,M,D)=>({...Fo(s,t),ok:c==="miss"?!P&&!M.startsWith("bad"):P,detail:c==="miss"?P?`reached the goal it must miss: ${M}`:`missed, as it must (${M})`:M,secs:D,trace:{walk:n.tr.walk.filter(F=>F.length>1),throws:n.tr.throws}});if(!o&&!a)return h(!1,"bad check: no goal (the level names no exit)");let d=P=>{let M=0;for(;M+1<r&&ui(t,M+1).t<=P+1e-6;)M++;return M},p=new Map;for(let P of t.shots){let M=d(P.t);p.set(M,[...p.get(M)??[],P])}let m=new Map;for(let P of t.gone??[]){let M=d(P.t);m.set(M,[...m.get(M)??[],P.index])}let g=new Map;for(let P of t.through??[])g.set(d(P.t)+1,P.index);i.feet.set(...t.start.feet),i.vel.set(0,0,0),i.yaw=t.start.yaw,n.newSeg(),n.run(.5,()=>({}));let _=l(),S=0,E=1/60,k=P=>{for(let M of m.get(P)??[])n.portals[M]&&(n.portals[M].state="off");for(let M of p.get(P)??[]){if(!n.portals[M.index])return`a shot with portal ${M.index}`;let D=i.feet.clone();D.y+=1.62;let F=n.throwPortal(M.index,D,new L(...M.at),M.size);if(!F.ok)return`the throw at ${M.t.toFixed(1)} s from ${vn(D)} was ${F.why??"refused"}`;if(M.pos&&F.pos&&Math.hypot(F.pos[0]-M.pos[0],F.pos[1]-M.pos[1],F.pos[2]-M.pos[2])>.6)return`the throw at ${M.t.toFixed(1)} s landed at ${F.pos.join(",")}, not ${M.pos.join(",")}`}return""};{let P=k(0);if(P)return h(!1,P,S)}let V=t.secs*2+10;for(let P=1;P<r&&!_;P++){let M=ui(t,P),D=ui(t,P-1),F=Math.max(.05,M.t-D.t),$=0,Q=g.get(P),oe=n.passes,ae=(D.f&ks)!==0;for(;;){let pe=M.x-i.feet.x,Me=M.z-i.feet.z,N=Math.hypot(pe,Me),X=Rt(i.feet,{x:M.x,z:M.z}),W=N>.05&&!(M.f&ko)?1:0;if(Q!==void 0&&n.passes===oe){let le=n.portals[Q];if(le&&le.state==="locked"){X=Rt(i.feet,le.pos);let K=Math.hypot(le.pos.x-i.feet.x,le.pos.z-i.feet.z);W=Math.abs(le.normal.y)>.5&&K<.25?0:1}}if(i.yaw=X,n.step(E,W,0,(M.f&hi)!==0||(D.f&hi)!==0,ae),ae&&i.vel.y>0&&(ae=!1),n.note(),S+=E,$+=E,l()){_=!0;break}if(i.feet.y<e.inside.min.y-4)return h(!1,`fell out of the room at ${S.toFixed(1)} s`,S);if(S>V)return h(!1,`out of time at ${vn(i.feet)}`,S);if(Q!==void 0){if(n.passes>oe)break;if($>F+3)return h(!1,`never went through portal ${Q} (at ${vn(i.feet)}, ${S.toFixed(1)} s)`,S);continue}let ce=(M.x-D.x)*pe+(M.z-D.z)*Me<0&&Math.hypot(M.x-D.x,M.z-D.z)>.05,H=!i.grounded;if(N<((M.f&ks)!==0?.06:.4)||ce||H&&$>=F)break;if($>F+3)return h(!1,`stuck at ${vn(i.feet)} on the way to ${[M.x,M.y,M.z].map(le=>+le.toFixed(2))} (${S.toFixed(1)} s)`,S)}if(_)break;let ue=k(P);if(ue)return h(!1,ue,S)}if(!_&&r){let P=ui(t,r-1);n.run(2,()=>({ahead:Math.hypot(P.x-i.feet.x,P.z-i.feet.z)>.2&&!(P.f&ko)?1:0,run:(P.f&hi)!==0,yaw:Rt(i.feet,{x:P.x,z:P.z})}),()=>_=l())}return _||(n.settle(),_=l()),h(_,_?`reached the ${o?"exit":"goal"} in ${S.toFixed(1)} s`:`ended at ${vn(i.feet)} short of the ${o?"exit":"goal"}`,S)}var bh=1,Je=(s,e,t)=>[+s.toFixed(2),+e.toFixed(2),+t.toFixed(2)],Sn=()=>typeof performance<"u"?performance.now():Date.now();function di(s){let e=fe.current;fe.current=s.room;try{return vh(s)}finally{fe.current=e}}function vh(s){let e=Sn(),t={},n=e,i=u=>{let f=Sn();t[u]=Math.round((f-n)*10)/10,n=f},r=s.log??(()=>{}),o=s.room,a=o.boxes,l=a.length,c=s.cell??.25,h=o.inside,d=[],p={cells:0,regions:0,spots:0,sims:0,rays:0,phases:t},m="",g=1,_=1/0,S=1/0,E=-1/0,k=-1/0;for(let u of a)_=Math.min(_,u.min.x),S=Math.min(S,u.min.z),E=Math.max(E,u.max.x),k=Math.max(k,u.max.z);_=Math.floor(_)-1,S=Math.floor(S)-1;let V=Math.ceil(E-_)+2,P=Math.ceil(k-S)+2,M=Array.from({length:V*P},()=>[]),D=u=>Math.max(0,Math.min(V-1,Math.floor((u-_)/g))),F=u=>Math.max(0,Math.min(P-1,Math.floor((u-S)/g)));for(let u=0;u<l;u++){let f=a[u];for(let x=D(f.min.x);x<=D(f.max.x);x++)for(let y=F(f.min.z);y<=F(f.max.z);y++)M[x*P+y].push(u)}let $=new Int32Array(l),Q=0,oe=[],ae=(u,f,x,y)=>{Q++,oe.length=0;for(let v=D(u);v<=D(x);v++)for(let b=F(f);b<=F(y);b++){let T=M[v*P+b];for(let w=0;w<T.length;w++){let A=T[w];$[A]!==Q&&($[A]=Q,oe.push(A))}}return oe.sort((v,b)=>v-b),oe},ue=new Map,pe=(u,f)=>{let x=D(u[0]),y=D(f[0]),v=F(u[2]),b=F(f[2]),T=((x*P+v)*4+(y-x))*4+(b-v),w=ue.get(T);return w||ue.set(T,w=ae(u[0],u[2],f[0],f[2]).slice()),w},Me=new Int32Array(l),N=0;function X(u,f,x,y,v,b){p.rays++,N++;let T=-1,w=1/0,A=-1,U=0,C=D(u),z=F(x),Y=y>0?1:-1,q=b>0?1:-1,te=Math.abs(y)>1e-12?g/Math.abs(y):1/0,me=Math.abs(b)>1e-12?g/Math.abs(b):1/0,de=Math.abs(y)>1e-12?((y>0?_+(C+1)*g:_+C*g)-u)/y:1/0,_e=Math.abs(b)>1e-12?((b>0?S+(z+1)*g:S+z*g)-x)/b:1/0,Xe=0;for(;;){let Te=M[C*P+z];for(let qe=0;qe<Te.length;qe++){let ct=Te[qe];if(Me[ct]===N)continue;Me[ct]=N;let Qe=a[ct];if(Qe.seeThrough)continue;let Nt=-1/0,Ci=1/0,Pi=-1,ur=0,hr=!1;for(let et=0;et<3;et++){let In=et===0?u:et===1?f:x,Ii=et===0?y:et===1?v:b,dr=et===0?Qe.min.x:et===1?Qe.min.y:Qe.min.z,fr=et===0?Qe.max.x:et===1?Qe.max.y:Qe.max.z;if(Math.abs(Ii)<1e-9){if(In<dr||In>fr){hr=!0;break}continue}let on=(dr-In)/Ii,Ln=(fr-In)/Ii,pr=-1;if(on>Ln){let oa=on;on=Ln,Ln=oa,pr=1}on>Nt&&(Nt=on,Pi=et,ur=pr),Ci=Math.min(Ci,Ln)}hr||Nt>Ci||Nt<0||Pi<0||(Nt<w||Nt===w&&ct<T)&&(T=ct,w=Nt,A=Pi,U=ur)}let lt=Math.min(de,_e);if(w<=lt+1e-9||lt===1/0)break;if(Xe=lt,de<_e){if(C+=Y,de+=te,C<0||C>=V)break}else if(z+=q,_e+=me,z<0||z>=P)break}return T<0?null:{box:T,t:w,axis:A,sign:U}}let W=Math.floor((h.min.x-3)/c)*c,ce=h.max.x+3,H=Math.floor((h.min.z-3)/c)*c,le=h.max.z+3,K=Math.ceil((ce-W)/c)+1,j=Math.ceil((le-H)/c)+1,ye=Array.from({length:K*j},()=>[]),G=[],B=[],Z=[],st=[],Ut=[],wn=[],Ie=[];for(let u=0;u<K;u++)for(let f=0;f<j;f++){let x=W+u*c,y=H+f*c;Ie.length=0;for(let A of ae(x-.3,y-.3,x+.3,y+.3)){let U=a[A];x+.3<=U.min.x||x-.3>=U.max.x||y+.3<=U.min.z||y-.3>=U.max.z||Ie.push([U.min.y,U.max.y,A])}if(!Ie.length)continue;Ie.sort((A,U)=>A[0]-U[0]);let v=Ie[0][0],b=Ie[0][1],T=Ie[0][2],w=[];for(let A=1;A<Ie.length;A++)Ie[A][0]<=b+1e-6?Ie[A][1]>b&&(b=Ie[A][1],T=Ie[A][2]):(w.push([v,b,T]),v=Ie[A][0],b=Ie[A][1],T=Ie[A][2]);w.push([v,b,T]);for(let A=0;A<w.length;A++){let U=w[A][1],C=A+1<w.length?w[A+1][0]:1/0;if(C-U<1.75+2e-4||U>h.max.y-1.75||U<h.min.y-1)continue;let z=G.length;G.push(x),B.push(U),Z.push(y),st.push(u*j+f),Ut.push(C),wn.push(w[A][2]),ye[u*j+f].push(z)}}let Fe=G.length;p.cells=Fe;let rt=(u,f)=>{let x=Math.round((u-W)/c),y=Math.round((f-H)/c);return x<0||y<0||x>=K||y>=j?-1:x*j+y},Ct=(u,f,x,y=.12,v=1)=>{let b=Math.round((u-W)/c),T=Math.round((x-H)/c),w=-1,A=1/0;for(let U=b-v;U<=b+v;U++)for(let C=T-v;C<=T+v;C++)if(!(U<0||C<0||U>=K||C>=j))for(let z of ye[U*j+C]){if(Math.abs(B[z]-f)>y)continue;let Y=(G[z]-u)**2+(Z[z]-x)**2+(B[z]-f)**2;Y<A&&(A=Y,w=z)}if(w<0&&v===1&&y<.36)return Ct(u,f,x,.36+.05,2);if(w<0&&v===2){for(let U=b-2;U<=b+2;U++)for(let C=T-2;C<=T+2;C++)if(!(U<0||C<0||U>=K||C>=j))for(let z of ye[U*j+C])B[z]<=f+.05&&(w<0||B[z]>B[w])&&(w=z)}return w},Bs=u=>G[u]<h.min.x||G[u]>h.max.x||Z[u]<h.min.z||Z[u]>h.max.z;i("cells");let Zt=new Int32Array(Fe).map((u,f)=>f),pi=u=>{for(;Zt[u]!==u;)u=Zt[u]=Zt[Zt[u]];return u},mi=[],Tn=Array.from({length:Fe},()=>[]),gi=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];for(let u=0;u<Fe;u++){let f=st[u],x=Math.floor(f/j),y=f%j;for(let v=0;v<8;v++){let b=x+gi[v][0],T=y+gi[v][1];if(b<0||T<0||b>=K||T>=j){Tn[u].push(v);continue}let w=!1,A=-1;for(let U of ye[b*j+T]){let C=B[U]-B[u];if(Math.abs(C)<=.36+.001){let z=Math.max(B[U],B[u]),Y=B[U]<B[u]?U:u;if(Ut[Y]>=z+1.75&&(w=!0,U>u)){let q=pi(u),te=pi(U);q!==te&&(Zt[q]=te)}}else C<0&&Ut[U]>=B[u]+1.75&&(A=A<0||B[U]>B[A]?U:A)}w||(Tn[u].push(v),A>=0&&v<4&&mi.push([u,A]))}}let he=new Int32Array(Fe),Qt=new Map;for(let u=0;u<Fe;u++){let f=pi(u);Qt.has(f)||Qt.set(f,Qt.size),he[u]=Qt.get(f)}let Se=Qt.size;p.regions=Se;let Ot=Array.from({length:Se},()=>[]);for(let u=0;u<Fe;u++)Ot[he[u]].push(u);let en=Array.from({length:Se},()=>new Map),zs=(u,f,x)=>{let y=he[u],v=he[f];return y===v||en[y].has(v)?!1:(en[y].set(v,{a:u,b:f,kind:x}),!0)};for(let[u,f]of mi)zs(u,f,"drop");i("walks");let Be=Ft({tracing:!1,near:pe});Be.useRaycast((u,f)=>{let x=X(u.x,u.y,u.z,f.x,f.y,f.z);if(!x)return null;let y=new L;return y.setComponent(x.axis,x.sign),{point:u.clone().addScaledVector(f,x.t),normal:y,distance:x.t,box:x.box}});let ee=Be.state,tn=u=>{let f=new Set([u]),x=[u];for(;x.length;){let y=x.pop();for(let v of en[y].keys())f.has(v)||(f.add(v),x.push(v))}return f},xi=[];{let u={min:new L(-60,-1,-5),max:new L(0,0,5),kind:"floor"},f=fe.current;fe.current={...o,boxes:[u],inside:{min:new L(-100,-100,-100),max:new L(100,100,100)}};let x=Ft({tracing:!1});x.state.feet.set(-30,1e-4,0),x.state.grounded=!0;let y=0,v=!1;for(let b=0;b<8;b+=1/60){let T=x.state.feet.x>-.3-.05;if(x.state.yaw=-Math.PI/2,x.step(1/60,1,0,!0,T&&!v),T&&!v&&x.state.vel.y>0&&(v=!0,y=x.state.feet.x),v&&xi.push({d:x.state.feet.x-y,h:x.state.feet.y}),x.state.feet.y<-12)break}fe.current=f}let Vs=Math.max(...xi.map(u=>u.h)),En=[];for(let u=0;-12+u*.05<=Vs+.36+.05;u++){let f=-12+u*.05,x=-1/0;for(let y of xi)y.h>=f-.36&&(x=Math.max(x,y.d));En.push(x)}let Hs=u=>u<-12?En[0]:En[Math.min(En.length-1,Math.floor((u+12)/.05))]??-1/0,Vo=Hs(-12),yi=[];{let u=fe.current;fe.current={...o,boxes:[],inside:{min:new L(-1e3,-1e3,-1e3),max:new L(1e3,1e3,1e3)}};let f=Ft({tracing:!1});f.state.feet.set(0,0,0),f.state.yaw=0;for(let x=0;x<240;x++)f.step(1/60,1,0,!0),f.state.vel.y=0,yi.push(-f.state.feet.z);fe.current=u}let Gs=u=>yi[Math.max(0,Math.min(yi.length-1,Math.round(u*60)))],Ws=[];for(let u=0;u<Fe;u++){if(!Tn[u].length)continue;let f=st[u],x=Math.floor(f/j),y=f%j;(x+y)%2||Ws.push(u)}let nn=2,_i=new Map,Ho=(u,f)=>(Math.floor(u/nn)+512)*4096+Math.floor(f/nn)+512;for(let u=0;u<Fe;u++){if(!Tn[u].length)continue;let f=Ho(G[u],Z[u]),x=_i.get(f);x||_i.set(f,x=[]),x.push(u)}let bi=new Map,An=Math.ceil(Math.min(Vo+1,9)/nn);for(let u of Ws){let f=he[u],x=Math.floor(G[u]/nn),y=Math.floor(Z[u]/nn);for(let v=x-An;v<=x+An;v++)for(let b=y-An;b<=y+An;b++){let T=_i.get((v+512)*4096+b+512);if(T)for(let w of T){let A=he[w];if(A===f)continue;let U=B[w]-B[u];if(U>Vs+.36)continue;let C=Math.hypot(G[w]-G[u],Z[w]-Z[u]),z=Hs(U)+2*.3+.3-C;if(z<0)continue;let Y=f+">"+A,q=bi.get(Y);q||bi.set(Y,q=[]);let te=q.findIndex(me=>Math.abs(G[me.a]-G[u])+Math.abs(Z[me.a]-Z[u])<1);if(te>=0)z>q[te].m&&(q[te]={a:u,b:w,m:z});else if(q.length<4)q.push({a:u,b:w,m:z});else{let me=0;for(let de=1;de<4;de++)q[de].m<q[me].m&&(me=de);z>q[me].m&&(q[me]={a:u,b:w,m:z})}}}}let Go=(u,f,x)=>{let y=0;for(let v=c;v<=2+1e-6;v+=c){let b=Ct(G[u]-f*v,B[u],Z[u]-x*v,.36);if(b<0||he[b]!==he[u])break;y=v}return y},Wo=(u,f,x)=>{p.sims++,p.sim_jump=(p.sim_jump??0)+1,Be.reset();let y=G[f]-G[u],v=Z[f]-Z[u],b=Math.hypot(y,v)||1,T=y/b,w=v/b,A=x==="stand"?0:Go(u,T,w),U=x==="early"?.6:0;ee.feet.set(G[u]-T*A,B[u]+1e-4,Z[u]-w*A),ee.vel.set(0,0,0),ee.grounded=!0,ee.yaw=Rt({x:0,z:0},{x:T,z:w});let C=!1,z=x==="off",Y=ee.feet.clone();for(let q=0;q<4;q+=1/60){let te=(ee.feet.x-G[u])*T+(ee.feet.z-Z[u])*w,me=!z&&te>=-U-.001,de=te<b+.3;if(Y.copy(ee.feet),Be.step(1/60,de?1:0,0,x!=="stand",me),Y.distanceTo(ee.feet)>1)return-1;if(me&&ee.vel.y>0&&(z=!0),!ee.grounded)C=!0;else if(C)break;if(ee.feet.y<h.min.y-4)return-1}for(let q=0;q<.5;q+=1/60)Be.step(1/60,0,0,!1);return Ct(ee.feet.x,ee.feet.y,ee.feet.z)};{let u=[...bi.entries()].sort((f,x)=>Math.max(...x[1].map(y=>y.m))-Math.max(...f[1].map(y=>y.m)));for(let[,f]of u){let x=he[f[0].a],y=he[f[0].b];if(!tn(x).has(y)){f.sort((v,b)=>b.m-v.m);for(let v of f.slice(0,2)){let b=B[v.b]>B[v.a]+.36;for(let T of b?["stand","run","early"]:["run","off"]){let w=Wo(v.a,v.b,T);if(w>=0&&he[w]!==x&&(zs(v.a,w,"jump"),r(`jump (${T}) from ${G[v.a]},${B[v.a]},${Z[v.a]} to ${G[w]},${B[w]},${Z[w]}`)),w>=0&&he[w]===y)break}if(tn(x).has(y))break}}}}i("jumps");let ze=[],Xs=1,Xo=(u,f,x)=>{for(let y of ae(u,x,u,x)){let v=a[y];if(u>v.min.x&&u<v.max.x&&f>v.min.y&&f<v.max.y&&x>v.min.z&&x<v.max.z)return!0}return!1};for(let u=0;u<l;u++){let f=a[u];if(!f.seeThrough)for(let x=0;x<3;x++)for(let y of[-1,1]){let v=new L;if(v.setComponent(x,y),Is(f,v))continue;let b=y>0?f.max.getComponent(x):f.min.getComponent(x);if(b<h.min.getComponent(x)-1e-6||b>h.max.getComponent(x)+1e-6)continue;let[T,w]=x===0?[1,2]:x===1?[0,2]:[0,1],A=f.min.clone().max(h.min),U=f.max.clone().min(h.max),C=U.getComponent(T)-A.getComponent(T),z=U.getComponent(w)-A.getComponent(w);if(C<.3||z<.3)continue;let Y=Math.max(1,Math.round(C/Xs)),q=Math.max(1,Math.round(z/Xs)),te=[];for(let me=0;me<Y;me++)for(let de=0;de<q;de++){let _e=new L;if(_e.setComponent(x,b),_e.setComponent(T,A.getComponent(T)+(me+.5)*C/Y),_e.setComponent(w,A.getComponent(w)+(de+.5)*z/q),Xo(_e.x+v.x*.02,_e.y+v.y*.02,_e.z+v.z*.02))continue;let Xe={point:_e,normal:v.clone(),distance:1,box:u},Te=null;if(x===1)for(let ct of[new L(0,-y,-1).normalize(),new L(1,-y,0).normalize()]){let Qe=yn(Xe,ct,1.6,[]);Qe&&(!Te||Qe.size>Te.size+1e-6)&&(Te=Qe)}else Te=yn(Xe,v.clone().negate(),1.6,[]);if(!Te||te.some(ct=>ct.pos.distanceTo(Te.pos)<.3))continue;let lt=x===1?y>0?"floor":"ceil":"wall",qe={id:ze.length,box:u,n:v,pos:Te.pos,quat:Te.quat,size:Te.size,type:lt,region:-1,enter:-1};te.push(qe),ze.push(qe)}}}p.spots=ze.length;for(let u of ze)if(u.type==="floor"){let f=Ct(u.pos.x,u.pos.y-.012,u.pos.z,.05);f>=0&&(u.region=he[f],u.enter=f)}else if(u.type==="wall"){let f=Le.y*u.size,x=u.pos.y-f;for(let y of[.3+.2,.3+.45]){let v=rt(u.pos.x+u.n.x*y,u.pos.z+u.n.z*y);if(!(v<0)){for(let b of ye[v])B[b]>x-1.5&&B[b]<x+2*f-.4&&B[b]<=x+.05&&(u.region=he[b],u.enter=b);if(u.enter>=0)break}}}i("spots");let qs=1.5,$s=Array.from({length:Se},()=>[]);{let u=new Set;for(let f=0;f<Fe;f++){let x=he[f]+":"+Math.floor(G[f]/qs)+","+Math.floor(Z[f]/qs);u.has(x)||(u.add(x),$s[he[f]].push(f))}}let Ys=new Map,qo=(u,f)=>{let x=u*ze.length+f,y=Ys.get(x);if(y!==void 0)return y;let v=Sn(),b=ze[f],T=Math.abs(b.n.x)>.5?0:Math.abs(b.n.y)>.5?1:2,w=-1;for(let A of $s[u]){let U=G[A],C=B[A]+1.62,z=Z[A],Y=b.pos.x-U,q=b.pos.y-C,te=b.pos.z-z;if(Y*b.n.x+q*b.n.y+te*b.n.z>=-.05)continue;let me=Math.hypot(Y,q,te),de=X(U,C,z,Y/me,q/me,te/me);if(de&&de.box===b.box&&de.axis===T&&Math.abs(de.t-me)<.1){w=A;break}}return Ys.set(x,w),t.seeing=Math.round(((t.seeing??0)+Sn()-v)*10)/10,w},Pt=Array.from({length:Se},()=>[]),It=2.2;for(let u of ze)u.enter<0||(u.type==="wall"?(Pt[u.region].push({spot:u.id,by:"walk into a wall portal",speed:It,from:u.enter,level:!0}),Pt[u.region].push({spot:u.id,by:"walk into a wall portal",speed:4.2,from:u.enter,level:!0}),Pt[u.region].push({spot:u.id,by:"run into a wall portal",speed:7,from:u.enter,level:!0})):u.type==="floor"&&Pt[u.region].push({spot:u.id,by:"step onto a floor portal",speed:It,from:u.enter}));{let u=ze.filter(f=>f.type==="floor"&&f.enter>=0);for(let[f,x]of mi)for(let y of u){let v=Le.x*y.size;if(Math.hypot(G[x]-y.pos.x,Z[x]-y.pos.z)>v||Math.abs(B[x]-(y.pos.y-.012))>.05)continue;let b=B[f]-B[x];Pt[he[f]].push({spot:y.id,by:`fall ${b.toFixed(1)} m into a floor portal`,speed:Math.sqrt(2*13.5*b),from:f}),Pt[he[f]].push({spot:y.id,by:`jump and fall ${b.toFixed(1)} m into a floor portal`,speed:Math.sqrt(6.6*6.6+2*13.5*b),from:f});break}}let js=new Map,$o=u=>{let f=js.get(u);if(f)return f;f=new Map;for(let x of tn(u))for(let y of Pt[x]){let v=y.speed<=It+1e-6?It:y.speed<=7+.5?y.speed>=7-1e-6?7:-1:2*Math.floor(y.speed/2);v>0&&!f.has(v+(y.level?"L":""))&&f.set(v+(y.level?"L":""),{...y,speed:v})}return js.set(u,f),f},Yo=Be.portals[1],ot=Be.portals[0],jo=(u,f)=>{u.pos.copy(f.pos),u.quat.copy(f.quat),u.box=f.box,u.size=u.sizeGoal=f.size,u.scale=1,u.state="locked",u.right.set(1,0,0).applyQuaternion(u.quat),u.up.set(0,1,0).applyQuaternion(u.quat),u.normal.set(0,0,1).applyQuaternion(u.quat)},Js=(u,f)=>u.distanceTo(ee.feet)<1?!1:(p.pushes=(p.pushes??0)+1,m||(m=`coming out of the ${f.type} portal at ${Je(f.pos.x,f.pos.y,f.pos.z).join(",")}, the body was put out of a box from ${Je(u.x,u.y,u.z).join(",")} to ${Je(ee.feet.x,ee.feet.y,ee.feet.z).join(",")} in one frame`),!0),Jo=(u,f,x,y,v)=>{p.sims++,Be.reset(),jo(Yo,u),ot.state="locked",ot.pos.set(1e4,1e4,1e4),ot.quat.identity(),ot.box=-1,ot.size=1,ot.scale=1,ot.right.set(1,0,0),ot.up.set(0,1,0),ot.normal.set(0,0,1),Be.passes=0,ee.feet.copy(u.pos).addScaledVector(u.n,.12),ee.feet.y=Ks(u,x),ee.feet.y<h.min.y&&Math.abs(u.n.y)<.5&&(ee.feet.y=h.min.y),Math.abs(u.n.y)<.5&&(ee.feet.y=_n(ee.feet,1.75,u.pos,u.n,Le.y*u.size,a)),ee.vel.copy(u.n).multiplyScalar(Math.max(f,It)),ee.grounded=!1,ee.yaw=y?Rt({x:0,z:0},y):Math.abs(u.n.y)<.5?Rt({x:0,z:0},{x:u.n.x,z:u.n.z}):0;let b=0,T=ee.feet.clone();for(let w=0;w<4;w+=1/60){let A=y&&ee.vel.y<v*f;if(T.copy(ee.feet),Be.step(1/60,A?1:0,0,!!A),Be.passes>0||Js(T,u))return-1;if(!ee.grounded)b++;else if(b>2||w>.25)break;if(ee.feet.y<h.min.y-4)return-1}for(let w=0;w<.3;w+=1/60)if(T.copy(ee.feet),Be.step(1/60,0,0,!1),Be.passes>0||Js(T,u))return-1;return Ct(ee.feet.x,ee.feet.y,ee.feet.z)},Ks=(u,f)=>f&&u.type==="wall"&&u.enter>=0&&Math.abs(B[u.enter]-(u.pos.y-Le.y*u.size))<.2?B[u.enter]+.001:u.pos.y+u.n.y*.12-1.75/2,Ko=(u,f,x)=>{let y=Math.abs(u.n.y)<.5?.3+.02:0,v=u.pos.x+u.n.x*y,b=u.pos.z+u.n.z*y,T=Ks(u,x);Math.abs(u.n.y)<.5&&(T=_n({x:u.pos.x+u.n.x*.12,y:T,z:u.pos.z+u.n.z*.12},1.75,u.pos,u.n,Le.y*u.size,a));let w=Math.max(f,It),A=u.n.x*w,U=u.n.z*w,C=u.n.y*w,z=1/30;for(let Y=0;Y<4;Y+=z){C-=13.5*z;let q=T+C*z,te=rt(v+A*z,b+U*z);if(te<0)return-1;let me=!1;for(let _e of ye[te])B[_e]<=Math.max(T,q)+.36&&Ut[_e]>=Math.min(T,q)+1.75-.05&&(me=!0);if(me)v+=A*z,b+=U*z;else if(A=U=0,te=rt(v,b),te<0)return-1;let de=-1;for(let _e of ye[te])B[_e]<=T+.01&&(de<0||B[_e]>B[de])&&(de=_e);if(T=q,de>=0&&T<=B[de])return de}return-1},Zs=new Map,vi=(u,f,x,y,v)=>{let b=u.id+"@"+f+(x?"L":"")+(y?`>${y.x.toFixed(1)},${y.z.toFixed(1)}@${v}`:""),T=Zs.get(b);if(T===void 0){Zs.set(b,T=Jo(u,f,x,y,v));let w="sim_"+u.type+(y?"_steer":"");p[w]=(p[w]??0)+1}return T},Qs=[],er=[];for(let u=0;u<Se;u++){let f=[1/0,-1/0,1/0,-1/0,1/0,-1/0],x=[];for(let y of Ot[u]){f[0]=Math.min(f[0],B[y]),f[1]=Math.max(f[1],B[y]),f[2]=Math.min(f[2],G[y]),f[3]=Math.max(f[3],G[y]),f[4]=Math.min(f[4],Z[y]),f[5]=Math.max(f[5],Z[y]);let v=st[y];Math.floor(v/j)%2+v%j%2===0&&x.push(y)}x.length||x.push(Ot[u][0]),Qs.push(f),er.push(x)}let tr=new Map,nr=(u,f)=>{let x=u.id+"@"+f,y=tr.get(x);if(y)return y;let v=f*f/(2*13.5),b=Gs(2*f/13.5)+2*.3+.3,T=u.pos.y,w=new Map;for(let A=0;A<Se;A++){let U=Qs[A];if(!(U[1]<=T+.36||U[0]>T+v+.36)&&!(u.pos.x<U[2]-b||u.pos.x>U[3]+b||u.pos.z<U[4]-b||u.pos.z>U[5]+b))for(let C of er[A]){if(B[C]<=T+.36||B[C]>T+v+.36)continue;let z=Math.hypot(G[C]-u.pos.x,Z[C]-u.pos.z);if(z>b)continue;let Y=B[C]-.36-T,q=(f+Math.sqrt(Math.max(0,f*f-2*13.5*Y)))/13.5;if(z>Gs(q)+2*.3+.3)continue;let te=w.get(A);(!te||z<te[1])&&w.set(A,[C,z])}}return y=[...w.entries()].map(([A,[U]])=>[A,U]),tr.set(x,y),y},ir=new Map,Zo=(u,f,x)=>{let y=u.id+"@"+f+(x?"L":""),v=ir.get(y);return v===void 0&&ir.set(y,v=Ko(u,f,x)),v},Qo=(u,f,x,y)=>{if(u.type==="floor")return nr(u,f).some(([b])=>!y.has(b));let v=Zo(u,f,x&&u.type==="wall");return v<0||!y.has(he[v])},ea=(u,f,x,y)=>{x=x&&u.type==="wall";let v=new Map,b=T=>{T>=0&&!y.has(he[T])&&!v.has(he[T])&&v.set(he[T],T)};if(u.type==="floor"){let T=nr(u,f).filter(([w])=>!y.has(w));if(!T.length)return v;b(vi(u,f,x,null,0));for(let[w,A]of T){if(v.has(w))continue;let U={x:G[A]-u.pos.x,z:Z[A]-u.pos.z};for(let C of[1,.4])if(b(vi(u,f,x,U,C)),v.has(w))break}}else b(vi(u,f,x,null,0));return v},sr=s.level,Bt=o.start.feet,Oe=Ct(Bt[0],Bt[1],Bt[2],.3);if(Oe<0){let u=rt(Bt[0],Bt[2]);if(u>=0)for(let f of ye[u])B[f]<=Bt[1]+.36&&(Oe<0||B[f]>B[Oe])&&(Oe=f)}Oe<0&&d.push("The start has no floor under it.");let Rn=Mn(sr),at=[];if(Rn){for(let u=0;u<Fe;u++)Ns(Rn,G[u],B[u],Z[u])&&at.push(u);at.length||d.push("The exit has no floor a body can stand on just through it.")}else d.push("The level names no exit (a link's `top`, or spots.exit).");let Mi=new Set(at.map(u=>he[u]));i("setup");let Ke=new Array(Se).fill(1/0),sn=new Array(Se).fill(null),rn=[],ta=Mh(sr,l),Lt=[];{let u=new Map;for(let f=0;f<Se;f++){let x=new Map,y=new Map;for(let b of Ot[f]){let T=kt(wn[b]);x.set(T,(x.get(T)??0)+1);let w=+B[b].toFixed(2);y.set(w,(y.get(w)??0)+1)}let v=b=>[...b.entries()].sort((T,w)=>w[1]-T[1])[0][0];Lt[f]=`${v(x)} ${v(y)} m`,u.set(Lt[f],(u.get(Lt[f])??0)+1)}for(let f=0;f<Se;f++)(u.get(Lt[f])??0)>1&&(Lt[f]+=" #"+f)}let Cn=u=>Lt[u];function kt(u){return ta[u]??"box-"+u}let Si=new Map,wi=new Set,Ti=(u,f,x)=>{let y=Si.get(u)??[];Si.set(u,y);let v=tn(u),b=new Set(v);for(let C=0;C<Se;C++)f(C)&&b.add(C);for(let C of y)C.kind==="portal"&&b.add(he[C.land]);let T=$o(u),w=0;for(let C of T.values())w=Math.max(w,C.speed);let A=new Map,U=new Set(y.map(C=>C.kind==="portal"?he[C.land]+":"+kt(ze[C.spot].box):""));for(let C of ze){let z=C.id,Y=-2;for(let q of T.values()){let te=q.speed;if(q.spot===z||C.type==="floor"&&te!==w&&te!==7&&te!==It||!Qo(C,te,!!q.level,x?v:b))continue;let me=kt(C.box)+"@"+C.type+"@"+Math.floor(C.pos.y/3);if((A.get(me)??0)>=6)continue;if(Y===-2&&(Y=qo(u,z)),Y<0)break;let de=ea(C,te,!!q.level,x?v:b);de.size||A.set(me,(A.get(me)??0)+1);for(let[_e,Xe]of de){let Te=_e+":"+kt(C.box);U.has(Te)||(U.add(Te),x||b.add(_e),y.push({kind:"portal",X:u,spot:z,eye:Y,way:q,land:Xe}),rn.push({from:Cn(u),to:Cn(_e),exitPiece:kt(C.box),exitFace:(C.n.x>.5?"+x":C.n.x<-.5?"-x":C.n.y>.5?"+y":C.n.y<-.5?"-y":C.n.z>.5?"+z":"-z")+" "+C.type,by:q.by,speed:+te.toFixed(1),exit:Je(C.pos.x,C.pos.y,C.pos.z),land:Je(G[Xe],B[Xe],Z[Xe]),fromRegion:u,toRegion:_e}))}}}return x&&wi.add(u),y};if(Oe>=0){let u=he[Oe];Ke[u]=0;let f=[u],x=0,y=[],v=0,b=new Uint8Array(Se);for(;;){for(;x<f.length;){let T=f[x++];if(!b[T]){b[T]=1;for(let[w,A]of en[T])Ke[w]>v&&(Ke[w]=v,sn[w]={...A,from:T},f.push(w));for(let w of Ti(T,A=>Ke[A]<=v+1,T===u)){if(w.kind!=="portal")continue;let A=he[w.land];Ke[A]>v+1&&(Ke[A]=v+1,sn[A]={...w,from:T},y.push(A))}}}if(!y.length)break;v++,f.length=0,x=0;for(let T of y)!b[T]&&Ke[T]===v&&f.push(T);y=[]}}i("search");let gt=u=>Ke[u]<1/0,Ze=-1;for(let u of Mi)gt(u)&&(Ze<0||Ke[u]<Ke[Ze])&&(Ze=u);let Pn=Ze>=0?Ke[Ze]:null,zt=new Uint8Array(Se),na=()=>{zt.fill(0);let u=Array.from({length:Se},()=>[]);for(let x=0;x<Se;x++)if(gt(x)){for(let y of en[x].keys())u[y].push(x);for(let y of Si.get(x)??[])y.kind==="portal"&&u[he[y.land]].push(x)}let f=[...Mi].filter(gt);for(let x of f)zt[x]=1;for(;f.length;){let x=f.pop();for(let y of u[x])zt[y]||(zt[y]=1,f.push(y))}};if(Ze>=0)for(let u=0;u<Se;u++){na();let f=!1;for(let x=0;x<Se;x++)gt(x)&&!zt[x]&&!wi.has(x)&&(Ti(x,()=>!1,!0),f=!0);if(!f)break}i("soft-locks");let ia=u=>{let f=Ot[u],x=1/0,y=1/0,v=-1/0,b=-1/0,T=0;for(let A of f)x=Math.min(x,G[A]),v=Math.max(v,G[A]),y=Math.min(y,Z[A]),b=Math.max(b,Z[A]),T+=B[A];let w=f[Math.floor(f.length/2)];return{id:u,cells:f.length,y:+(T/f.length).toFixed(2),at:Je(G[w],B[w],Z[w]),min:Je(x,0,y),max:Je(v,0,b),piece:Lt[u],outside:f.every(Bs)}},rr=[],or=[],Ei=[],Ai=[],ar=0,lr=0,sa=Math.ceil(.25/(c*c));for(let u=0;u<Se;u++){let f=gt(u)&&(Ze<0||zt[u])?null:ia(u);if(!f)continue;if(f.outside){ar++;continue}if(f.cells<sa){lr++;continue}let x=gt(u)?or:rr;for(let y of Ot[u])Bs(y)||x.push(+G[y].toFixed(2),+Z[y].toFixed(2),+B[y].toFixed(2));(gt(u)?Ai:Ei).push(f)}Ei.sort((u,f)=>f.cells-u.cells),Ai.sort((u,f)=>f.cells-u.cells);let Vt=[];if(Ze>=0&&Oe>=0){let u=[];for(let b=Ze;sn[b];b=sn[b].from)u.unshift(sn[b]);let f=Oe,x=b=>Je(G[b],B[b],Z[b]),y=(b,T)=>{let w=he[b],A=new Map([[b,-1]]),U=[b],C=-1;for(let Y=0;Y<U.length;Y++){let q=U[Y];if(T(q)){C=q;break}let te=st[q],me=Math.floor(te/j),de=te%j;for(let[_e,Xe]of gi){let Te=me+_e,lt=de+Xe;if(!(Te<0||lt<0||Te>=K||lt>=j))for(let qe of ye[Te*j+lt])he[qe]===w&&!A.has(qe)&&Math.abs(B[qe]-B[q])<=.36+.001&&(A.set(qe,q),U.push(qe))}}if(C<0)return{end:b,path:[x(b)]};let z=[];for(let Y=C;Y>=0;Y=A.get(Y))z.unshift(x(Y));return{end:C,path:z.filter((Y,q)=>q%4===0||q===z.length-1)}};for(let b of u)if(b.kind==="portal"){let T=ze[b.spot],w=b.way,A=ze[w.spot],U=y(f,Y=>Y===b.eye);U.path.length>1&&Vt.push({kind:"walk",path:U.path});let C=Y=>Je(Y.x,Y.y,Y.z),z=w.from;Vt.push({kind:"portal",eye:x(b.eye),exit:{pos:C(T.pos),normal:C(T.n),size:+T.size.toFixed(2),piece:kt(T.box)},enter:{pos:C(A.pos),normal:C(A.n),size:+A.size.toFixed(2),piece:kt(A.box),by:w.by,eye:x(z)},speed:+w.speed.toFixed(1),to:x(b.land),path:[x(z),C(A.pos),C(T.pos),x(b.land)]}),f=b.land}else{let T=y(f,w=>w===b.a);T.path.length>1&&Vt.push({kind:"walk",path:T.path}),Vt.push({kind:b.kind,from:x(b.a),to:x(b.b)}),f=b.b}let v=y(f,b=>Mi.has(he[b])&&at.includes(b));v.path.length>1&&Vt.push({kind:"walk",path:v.path})}let Ri=[];for(let u of s.probes??[]){let f=Ct(u.at[0],u.at[1],u.at[2],.3);if(f<0){Ri.push({name:u.name,region:null,free:[],moves:[]});continue}let x=he[f],y=rn.length;wi.has(x)||Ti(x,()=>!1,!0);let v=rn.slice(y).concat(rn.slice(0,y).filter(b=>b.fromRegion===x));Ri.push({name:u.name,region:Cn(x),free:[...tn(x)].filter(b=>b!==x).map(Cn),moves:v})}let cr=Pn===0;Oe>=0&&Rn&&Ze<0&&d.push("The exit can't be reached from the start."),cr&&d.push("The exit is reachable without a portal."),m&&d.push(`Possible movement glitch (${p.pushes} time(s)): ${m}. Not counted as a way anywhere.`),i("answer"),r(`solver: ${Fe} cells, ${Se} regions, ${ze.length} portal spots, ${p.sims} sims, ${p.rays} rays`);let ra=at.length?Je(G[at[0]],B[at[0]],Z[at[0]]):null;return{version:bh,ms:Math.round(Sn()-e),stats:p,start:Oe>=0?Je(G[Oe],B[Oe],Z[Oe]):null,exit:{found:!!Rn&&at.length>0,at:ra,reachable:Ze>=0,pairs:Pn,shots:Pn===null?null:Pn*2,zeroPortal:cr},route:Vt,unreachable:rr,softlock:or,regions:{unreachable:Ei,softlock:Ai,outside:ar,specks:lr},moves:rn.filter(u=>gt(u.fromRegion)),warnings:d,cell:c,probes:Ri}}function Mh(s,e){try{let t=mn(s,pt).owner;return t.length===e?t:[]}catch{return[]}}var Sh=s=>JSON.parse(JSON.stringify(s));var Uo=s=>s.plan?.intent??[],Us=s=>Uo(s).filter(e=>e.at).map(e=>({name:`intent:${e.id}`,at:e.at}));function Fs(s,e,t){let n=s.probes.find(o=>o.name===`intent:${e}`);if(!n||n.region===null)return"none";let i=s.unreachable,r=s.cell*.75;for(let o=0;o<i.length;o+=3)if(Math.abs(i[o]-t[0])<=r&&Math.abs(i[o+1]-t[2])<=r&&Math.abs(i[o+2]-t[1])<.4)return"no";return"yes"}function wh(s){let e=Sh(s);for(let t of e.pieces)t.refuse=!0,delete t.faces;return e}function Oo(s,e,t,n={}){let i=Uo(s),r=null,o=()=>{if(r)return r;let a=wh(s);return r=di({level:a,room:Kt(a,pt),cell:n.cell??t.cell,probes:Us(s)}),r};return i.map(a=>{let l=(h,d)=>({id:a.id,text:a.text,kind:a.kind,ok:h,detail:d}),c=t.exit;switch(a.kind){case"pairs":{if(!c.reachable||c.pairs===null)return l(!1,"the exit can't be reached");let h=a.min??0,d=a.max??1/0,p=c.pairs>=h&&c.pairs<=d;return l(p,`the exit takes ${c.pairs} pair${c.pairs===1?"":"s"} at fewest (${a.min!==void 0?`at least ${a.min}`:""}${a.min!==void 0&&a.max!==void 0?", ":""}${a.max!==void 0?`at most ${a.max}`:""} wanted)`)}case"reach":{let h=a.expect!==!1,d=Fs(t,a.id,a.at);return d==="none"?l(!1,`nowhere to stand at ${a.at.join(", ")}`):l(d==="yes"===h,d==="yes"?"reached":"never reached")}case"portalOnly":{let h=Fs(t,a.id,a.at);if(h==="none")return l(!1,`nowhere to stand at ${a.at.join(", ")}`);if(h==="no")return l(!1,"never reached, even with portals");let d=Fs(o(),a.id,a.at);return l(d!=="yes",d==="yes"?"reached without a portal too (walking, jumping or dropping)":"reached, and only through a portal")}case"noSoftlock":{let h=t.regions.softlock.length;return l(h===0,h?`${h} place${h===1?"":"s"} you can get to and not on from: ${t.regions.softlock.slice(0,3).map(d=>`${d.piece} (top ${d.y} m)`).join(", ")}`:"no soft-locks")}case"route":{let h=a.by??"",d=t.route.filter(m=>m.kind==="portal"),p=d.find(m=>m.enter.by.includes(h));return c.reachable?l(!!p,p?`the shortest route goes in by "${p.enter.by}"`:`the shortest route goes in by ${d.map(m=>`"${m.enter.by}"`).join(", ")||"no portal"}`):l(!1,"the exit can't be reached")}}return l(!1,`unknown kind "${String(a.kind)}"`)})}var fi=null,Os=!1,Bo=s=>self.postMessage(s);function zo(){if(Os||!fi)return;Os=!0;let{id:s,level:e}=fi;fi=null;let t=performance.now();try{let n=xo(e);if(n)throw new Error(n);let i=Kt(e,pt),r=di({level:e,room:i,probes:Us(e)}),o=Do(e,i).map(({trace:l,...c})=>c),a=Oo(e,i,r);Bo({id:s,rev:Ds(e),result:r,checks:o,intent:a,ms:Math.round(performance.now()-t)})}catch(n){Bo({id:s,rev:"",result:null,checks:[],error:String(n?.message??n),ms:Math.round(performance.now()-t)})}Os=!1,setTimeout(zo,0)}self.addEventListener("message",s=>{fi=s.data,setTimeout(zo,0)});
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
