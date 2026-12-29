import { useEffect, useRef } from 'react';

// Coordinates are in half-size source tiles. Each part rotates as a whole
// around its joint without blending faces or fingers from adjacent poses.
const scenes = {
  team: {
    beats: [820, 880, 960, 980, 1050, 760],
    necks: [[134,89],[134,89],[133,86],[122,83],[128,83],[128,83]],
    desk: [[0,0],[2,0],[4,0],[.5,-.5],[1.5,-.5],[3,-.5]]
  },
  paper: {
    beats: [750, 910, 990, 720, 1260, 990],
    necks: [[80,91],[78,96],[77,97],[71,93],[68,93],[65,93]]
  },
  build: {
    beats: [840, 780, 650, 560, 880, 680],
    necks: [[152,71],[143,86],[155,71],[157,66],[158,66],[156,66]]
  }
};

function paint(ctx, image, id, pose, phase) {
  const scene = scenes[id];
  const [dx,dy] = scene.desk?.[pose] ?? [0,0];
  const [nx,ny] = scene.necks[pose];
  const draw = () => ctx.drawImage(image, pose%3*512, Math.floor(pose/3)*512, 512,512, 0,0,256,256);
  ctx.setTransform(2,0,0,2,2*dx,2*dy);
  ctx.fillStyle='#101112';
  ctx.fillRect(-6,-6,268,268);
  draw();

  // The envelope brings each gesture to rest at the pose boundary.
  const wave = Math.sin(phase*Math.PI)**2;
  const beat = Math.sin(phase*Math.PI*2)*wave;
  function rotate(x,y,angle,path) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.translate(-x,-y);
    ctx.clip(new Path2D(path));
    draw();
    ctx.restore();
  }

  const small = id === 'build';
  const w = small ? 34 : id==='paper' ? 39 : 43;
  const tilt = (pose%2 ? -1 : 1)*wave*.048 + beat*.034;
  rotate(nx,ny,tilt,
    `M${nx-w} 3 h${2*w} V${ny-16} L${nx+17} ${ny-4} L${nx+10} ${ny+4} h-20 L${nx-18} ${ny-4} L${nx-w} ${ny-16} Z`);

  if(id==='team') {
    if(pose===1) rotate(100,157,.045*beat,'M83 149 L112 142 L136 221 L94 226 Z');
    if(pose===2) rotate(87,126,.14*beat,'M85 99 L65 103 L61 120 L63 144 L85 155 L96 128 Z');
    if(pose===3) rotate(171,123,-.12*beat,'M157 124 L176 114 L204 118 L204 159 L175 166 Z');
    if(pose===4) rotate(83,133,.085*beat,'M63 136 L74 106 L94 75 L117 81 L119 116 L87 145 Z');
  } else if(id==='paper') {
    if(pose===1 || pose===2) rotate(77,192,.027*beat,'M8 157 L29 126 L148 127 L148 222 L27 222 Z');
    if(pose===4) rotate(135,164,-.036*beat,'M129 143 L162 139 L173 131 L207 118 L209 127 L197 134 L200 146 L166 156 L139 178 Z');
    if(pose===5) rotate(115,179,.043*beat,'M107 165 L146 157 L165 139 L170 143 L166 151 L185 149 L187 159 L153 176 L117 195 Z');
  } else {
    if(pose===4) rotate(114,89,.14*beat,'M98 92 L98 41 L128 41 L133 79 L120 96 Z');
    if(pose<3) rotate(171,131,.043*wave*Math.sin(phase*8*Math.PI),'M125 119 L176 118 L176 140 L127 140 Z');
  }
}

export default function MomentAnimation({id,alt,playing}) {
  const canvas=useRef(null);
  const elapsed=useRef(0);
  const source=useRef(null);
  useEffect(()=>{
    const ctx=canvas.current.getContext('2d');
    const image=source.current ??= new Image();
    const {beats}=scenes[id];
    const duration=beats.reduce((sum,ms)=>sum+ms,0);
    let frame, previous;
    function tick(now){
      if(previous!==undefined) elapsed.current=(elapsed.current+Math.min(64,now-previous))%duration;
      previous=now;
      let time=elapsed.current, pose=0;
      while(time>=beats[pose]) time-=beats[pose++];
      paint(ctx,image,id,pose,time/beats[pose]);
      if(playing) frame=requestAnimationFrame(tick);
    }
    if(image.complete && image.naturalWidth) frame=requestAnimationFrame(tick);
    else {
      image.onload=()=>{frame=requestAnimationFrame(tick);};
      image.src='/images/moment-'+id+'.webp';
    }
    return ()=>{image.onload=null;cancelAnimationFrame(frame);};
  },[id,playing]);
  return <canvas className="moment-frames" role="img" aria-label={alt} width="512" height="512" ref={canvas}/>;
}
