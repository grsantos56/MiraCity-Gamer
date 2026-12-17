// ================== COLISÃO COM O MUNDO ==================
function circlePush(x,y,r,waterOK){
  let px=0,py=0;
  const tx0=Math.floor((x-r)/T),tx1=Math.floor((x+r)/T),ty0=Math.floor((y-r)/T),ty1=Math.floor((y+r)/T);
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const t=tget(tx,ty);if(!isSolid(t))continue;if(waterOK&&t===TW)continue;
    const X=x+px,Y=y+py;
    const cx=clamp(X,tx*T,tx*T+T),cy=clamp(Y,ty*T,ty*T+T);
    const dx=X-cx,dy=Y-cy,d2=dx*dx+dy*dy;
    if(d2<r*r){
      if(d2<1e-6){
        const lx=X-tx*T,rx=tx*T+T-X,ly=Y-ty*T,ry=ty*T+T-Y,m=Math.min(lx,rx,ly,ry);
        if(m===lx)px-=lx+r;else if(m===rx)px+=rx+r;else if(m===ly)py-=ly+r;else py+=ry+r;
      }else{const d=Math.sqrt(d2),k=(r-d)/d;px+=dx*k;py+=dy*k}
    }
  }
  return[px,py];
}
function los(x0,y0,x1,y1){
  const d=dist(x0,y0,x1,y1),n=Math.ceil(d/16);
  for(let i=1;i<n;i++){const t=tileAt(lerp(x0,x1,i/n),lerp(y0,y1,i/n));if(t===TB||t===TF)return false}
  return true;
}
function segPointDist2(ax,ay,bx,by,px,py){
  const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;t=clamp(t,0,1);
  return dist2(ax+dx*t,ay+dy*t,px,py);
}
