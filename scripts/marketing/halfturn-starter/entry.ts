/* Everything the starter needs from our own 3D code, in one file for a page opened by double-click. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { loadPeople3d, makePerson3d, dressPerson3d, poseClips, poseFingers, fingersDeg, turnBoneInBody } from "../../../lib/star/people3d";
import { loadAnims3d, addClips, clipInfo, scaleInfo } from "../../../lib/star/three3d/footballAnims";
import { groundSpeedOf } from "../../../lib/star/three3d/stride";
import { makeRealBall } from "../../../lib/star/three3d/realBall";
import { addToonFace, toonFaceFor, blinkAt } from "../../../lib/star/style3d/toon/face";
import { TOON_ALL_HEADS } from "../../../lib/star/style3d/toon/bodies";
import { createStyleKit } from "../../../lib/star/style3d/kit";
import { buildStadium } from "../../../lib/star/style3d/stadium";
import { STYLES } from "../../../lib/star/style3d/styles";
import { Muxer, ArrayBufferTarget } from "mp4-muxer";

const files = (globalThis as any).KIB_FILES as Record<string, string>;
export function fileBytes(name: string): ArrayBuffer {
  const s = atob(files[name]); const a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
}
class PackedLoader extends GLTFLoader {
  loadAsync(url: string): any {
    const name = url.split("?")[0].split("/").pop()!;
    if (!files[name]) return Promise.reject(new Error("not in the starter: " + name));
    return this.parseAsync(fileBytes(name), "");
  }
}
export function makeLoader() { const l = new PackedLoader(); l.setMeshoptDecoder(MeshoptDecoder as any); return l; }
Object.assign(globalThis, { THREE, KIBLIB: {
  THREE, SkeletonUtils, makeLoader, fileBytes, loadPeople3d, makePerson3d, dressPerson3d, poseClips, poseFingers, fingersDeg, turnBoneInBody,
  loadAnims3d, addClips, clipInfo, scaleInfo, groundSpeedOf, makeRealBall, addToonFace, toonFaceFor, blinkAt, TOON_ALL_HEADS,
  createStyleKit, buildStadium, STYLES, Muxer, ArrayBufferTarget,
} });
