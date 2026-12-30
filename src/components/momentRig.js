import {
  Bone, CanvasTexture, Float32BufferAttribute, MathUtils, MeshBasicMaterial,
  OrthographicCamera, PlaneGeometry, Scene, Skeleton, SkinnedMesh,
  SRGBColorSpace, Uint16BufferAttribute, WebGLRenderer
} from 'three';

// Pivots use the original 512px artwork coordinates, measured from top left.
// The first bone remains fixed. The other bones form two chains from the spine.
const pivots = {
  team: [[0,0], [254,362], [255,171], [190,197], [166,273], [160,264]],
  paper: [[0,0], [145,315], [139,190], [199,246], [272,320], [337,291]],
  build: [[0,0], [318,262], [304,153], [358,180], [355,255], [313,264]]
};
const ramp = (x, a, b) => MathUtils.smootherstep(x, a, b);
function region(x, y, l, top, r, bottom, feather) {
  return ramp(x,l-feather,l) * (1-ramp(x,r,r+feather)) *
    ramp(y,top-feather,top) * (1-ramp(y,bottom,bottom+feather));
}

// Smooth joint weights keep adjacent triangles connected. Narrow falloffs at
// the edge of a gesture protect the audience, monitor and keyboard.
function influences(id, x, y) {
  if (id === 'team') return [
    region(x,y,183,65,325,272,72) * (1-ramp(y,300,362)),
    region(x,y,215,28,330,151,43),
    region(x,y,135,204,179,285,28) * ramp(x,104,124),
    1-ramp(x,165,197), 1-ramp(x,151,182)
  ];
  if (id === 'paper') return [
    region(x,y,54,64,192,239,40),
    region(x,y,48,38,203,169,42),
    // The finger runs diagonally above the monitor bezel. Keep the
    // exposed bezel and the stand underneath the arm at zero weight.
    region(x,y,211,243,410,324,22) *
      ramp(y, 369-.34*x-12, 369-.34*x+12) *
      (1-ramp(y, 295-.51*(x-360), 310-.51*(x-360))) *
      (1-ramp(x,361,389)*ramp(y,276,289)) *
      (1-ramp(x,253,301)*ramp(y,311,332)),
    ramp(x,232,285), ramp(x,318,358)
  ];
  return [
    region(x,y,273,61,342,202,39),
    region(x,y,263,23,353,130,37),
    region(x,y,262,238,358,270,14) * ramp(x,248,260),
    1-ramp(x,333,365), 1-ramp(x,283,325)
  ];
}

function makeCharacter(tile, id) {
  const geometry = new PlaneGeometry(512,512,128,128);
  geometry.translate(256,-256,0);
  const pos = geometry.attributes.position;
  const weights = [], indices = [];
  for (let i=0; i<pos.count; i++) {
    const x = pos.getX(i), y = -pos.getY(i);
    const [spine, head, arm, elbow, wrist] = influences(id,x,y);
    const upper = arm * (1-elbow);
    const lower = arm * elbow;
    const body = (1-arm) * spine;
    const fixed = (1-arm) * (1-spine);
    // The head and wrist never overlap. Fold any very small residual
    // weights into the fixed bone so the four weights always total one.
    const joints = [[1,body*(1-head)], [2,body*head], [3,upper],
      [4,lower*(1-wrist)], [5,lower*wrist]].filter(([,w]) => w>0).sort((a,b)=>b[1]-a[1]);
    const slots = [[0,fixed], ...joints.slice(0,3)];
    for (const [,weight] of joints.slice(3)) slots[0][1] += weight;
    while (slots.length<4) slots.push([0,0]);
    for (const [index,weight] of slots) {
      indices.push(index);
      weights.push(weight);
    }
  }
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights,4));
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  const mesh = new SkinnedMesh(geometry,new MeshBasicMaterial({map}));
  const bones = pivots[id].map(()=>new Bone());
  const parents = [-1,0,1,1,3,4];
  pivots[id].forEach(([x,y], i) => {
    const parent = parents[i];
    const [px,py] = pivots[id][parent] ?? [0,0];
    bones[i].position.set(x-px,py-y,0);
    (bones[parent] ?? mesh).add(bones[i]);
  });
  mesh.bind(new Skeleton(bones));
  mesh.frustumCulled = false;
  return mesh;
}

function pose(id, bones, time) {
  const [,spine,head,shoulder,elbow,wrist] = bones;
  const breath = Math.sin(time*1.65);
  const gesture = Math.sin(time*2.35) * (.6+.4*Math.cos(time*1.17));
  spine.rotation.z = .012*Math.sin(time*1.12);
  spine.position.y = -pivots[id][1][1] + (id === 'paper' ? 1 : 1.9)*breath;
  head.rotation.z = .036*Math.sin(time*1.84)+.023*gesture;
  head.rotation.y = .095*Math.sin(time*1.32);
  head.rotation.x = .085*Math.sin(time*2.27);
  if (id==='team') {
    shoulder.rotation.z = .058*gesture;
    elbow.rotation.z = .072*Math.sin(time*2.35-.45);
    wrist.rotation.z = .056*Math.sin(time*2.35-.8);
  } else if (id==='paper') {
    // Counter the torso sway to keep the fingertip near its target.
    shoulder.rotation.z = -spine.rotation.z + .006*gesture;
    elbow.rotation.z = .016*Math.sin(time*1.9);
    wrist.rotation.z = .012*Math.sin(time*1.9-.5);
  } else {
    const typing = (.55+.45*Math.cos(time*1.7))*Math.sin(time*17);
    head.rotation.z += .03*Math.sin(time*2.8);
    elbow.rotation.z = .023*typing;
    wrist.rotation.z = .042*typing;
  }
}

export function createRig(canvas, tile, id) {
  const context = canvas.getContext('webgl2', { alpha:true, antialias:false });
  if (!context) return null;
  const renderer = new WebGLRenderer({canvas, context, alpha:true});
  const camera = new OrthographicCamera(0,512,0,-512,1,500);
  camera.position.z = 200;
  const scene = new Scene();
  const mesh = makeCharacter(tile,id);
  scene.add(mesh);
  let frame, previous, elapsed = 0;
  function tick(now) {
    if (previous !== undefined && now - previous < 15) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (previous !== undefined) elapsed += Math.min(50,now-previous)/1000;
    previous = now;
    pose(id,mesh.skeleton.bones,elapsed);
    renderer.render(scene,camera);
    frame = requestAnimationFrame(tick);
  }
  renderer.render(scene,camera);
  return {
    play(enabled) {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (enabled) frame = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(frame);
      mesh.skeleton.dispose();
      mesh.geometry.dispose();
      mesh.material.map.dispose();
      mesh.material.dispose();
      renderer.dispose();
    }
  };
}

