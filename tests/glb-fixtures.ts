/** Small original test geometry: a textured cuboid, generated without external assets. */
export function boxGlb(width = 1, height = 2, depth = 3, png?: Uint8Array): Uint8Array<ArrayBuffer> {
  const positions = new Float32Array([0,0,0, width,0,0, width,height,0, 0,height,0, 0,0,depth, width,0,depth, width,height,depth, 0,height,depth]);
  const uv = new Float32Array([0,0, 1,0, 1,1, 0,1, 0,0, 1,0, 1,1, 0,1]);
  const indices = new Uint16Array([0,2,1,0,3,2, 4,5,6,4,6,7, 0,1,5,0,5,4, 3,7,6,3,6,2, 0,4,7,0,7,3, 1,2,6,1,6,5]);
  const chunks = [new Uint8Array(positions.buffer), new Uint8Array(uv.buffer), new Uint8Array(indices.buffer), ...(png ? [png] : [])];
  const views: { buffer: number; byteOffset: number; byteLength: number; target?: number }[] = [];
  let total = 0;
  chunks.forEach((chunk, i) => { views.push({ buffer: 0, byteOffset: total, byteLength: chunk.length, ...(i < 3 ? { target: i === 2 ? 34963 : 34962 } : {}) }); total += Math.ceil(chunk.length / 4) * 4; });
  const bin = new Uint8Array(total); chunks.forEach((chunk,i) => bin.set(chunk, views[i].byteOffset));
  const scene = {
    asset: { version: "2.0", generator: "OBJEX original test fixture" }, scene: 0,
    scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 8, type: "VEC3", min: [0,0,0], max: [width,height,depth] }, { bufferView: 1, componentType: 5126, count: 8, type: "VEC2" }, { bufferView: 2, componentType: 5123, count: 36, type: "SCALAR" }],
    buffers: [{ byteLength: total }], bufferViews: views,
    materials: [{ name: "Imported fixture material", doubleSided: true, pbrMetallicRoughness: { ...(png ? { baseColorTexture: { index: 0 } } : { baseColorFactor: [0.6,0.3,1,1] }), metallicFactor: 0, roughnessFactor: 1 } }],
    ...(png ? { images: [{ bufferView: 3, mimeType: "image/png" }], textures: [{ source: 0 }] } : {}),
  };
  return packGlb(scene, bin);
}
export function packGlb(scene: object, bin?: Uint8Array): Uint8Array<ArrayBuffer> {
  const json = new TextEncoder().encode(JSON.stringify(scene));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const binaryLength = bin ? Math.ceil(bin.length / 4) * 4 : 0;
  const result = new Uint8Array(20 + jsonLength + (bin ? 8 + binaryLength : 0));
  const view = new DataView(result.buffer);
  view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,result.length,true);
  view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);
  result.fill(32,20,20+jsonLength);result.set(json,20);
  if(bin){view.setUint32(20+jsonLength,binaryLength,true);view.setUint32(24+jsonLength,0x004e4942,true);result.set(bin,28+jsonLength);}
  return result;
}
