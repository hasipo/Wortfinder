// Kleines neuronales Netz (DoodleNet), rechnet komplett auf dem Gerät.
// Das Modell liegt nicht in dieser App. Das Handy holt es einmal von der Seite des Autors
// (github.com/yining1023/doodleNet) und speichert es dann bei sich.
const MODEL_URL='https://raw.githubusercontent.com/yining1023/doodleNet/7a4708e4d2be126d30679807b85ac5f5489c09f5/demo/DoodleClassifier_345/model/group1-shard1of1.bin';
const MODEL_BYTES=2176804;
let W=null;
function setWeights(buffer){
  if(buffer.byteLength!==MODEL_BYTES)throw new Error('Modell unvollständig');
  const all=new Float32Array(buffer);
  const shapes=[[3,3,1,16],[16],[3,3,16,16],[16],[3,3,16,32],[32],[3,3,32,32],[32],[3,3,32,64],[64],[3,3,64,64],[64],[576,512],[512],[512,345],[345]];
  let o=0; W=shapes.map(s=>{const n=s.reduce((a,b)=>a*b,1);return all.subarray(o,o+=n)});
}
function conv(x,n,ci,co,k,b){
  const out=new Float32Array(n*n*co);
  for(let y=0;y<n;y++)for(let X=0;X<n;X++)for(let f=0;f<co;f++){
    let s=b[f];
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
      const yy=y+i,xx=X+j; if(yy<0||xx<0||yy>=n||xx>=n)continue;
      for(let c=0;c<ci;c++)s+=x[(yy*n+xx)*ci+c]*k[(((i+1)*3+j+1)*ci+c)*co+f];
    }
    out[(y*n+X)*co+f]=s>0?s:0;
  }
  return out;
}
function pool(x,n,c){
  const m=n>>1,out=new Float32Array(m*m*c);
  for(let y=0;y<m;y++)for(let X=0;X<m;X++)for(let f=0;f<c;f++){
    const a=((2*y)*n+2*X)*c+f,d=a+n*c;
    out[(y*m+X)*c+f]=Math.max(x[a],x[a+c],x[d],x[d+c]);
  }
  return out;
}
function dense(x,k,b){
  const out=Float32Array.from(b),n=out.length;
  for(let i=0;i<x.length;i++){const v=x[i];if(v)for(let j=0;j<n;j++)out[j]+=v*k[i*n+j];}
  return out;
}
// input: 784 Werte, 0 = leer, 1 = Strich; predict erwartet die Merkmale
// Merkmale einer Zeichnung, dient auch zum Vergleich mit eigenen Zeichnungen
function features(input){
  const w=W; let x=input;
  x=conv(x,28,1,16,w[0],w[1]); x=conv(x,28,16,16,w[2],w[3]); x=pool(x,28,16);
  x=conv(x,14,16,32,w[4],w[5]); x=conv(x,14,32,32,w[6],w[7]); x=pool(x,14,32);
  x=conv(x,7,32,64,w[8],w[9]); x=conv(x,7,64,64,w[10],w[11]); x=pool(x,7,64);
  return dense(x,w[12],w[13]).map(Math.tanh);
}
function similarity(a,b){let p=0,x=0,y=0;for(let i=0;i<a.length;i++){p+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return p/(Math.sqrt(x*y)||1)}
function predict(x,top=6){
  const w=W;
  x=dense(x,w[14],w[15]); // Reihenfolge wie nach Softmax
  return Array.from(x,(v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,top).map(p=>LABELS[p[1]]);
}
