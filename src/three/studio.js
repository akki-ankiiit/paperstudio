import * as THREE from "three";

/**
 * Product-photography lighting for the carriage, shared by the writing screen, the studio
 * thumbnails and exported pages.
 *
 * The reflections come from a small virtual studio rendered into an environment map: a large
 * overhead softbox, a tall strip on the key side and a thin rim strip behind. Glossy finishes pick
 * these up as clean highlight bands along the capsule, which reads as shine; matte finishes just
 * get soft, even light. Direct lights add the shading and a crisp specular point.
 */

function panel(width, height, intensity, position, lookAt = [0, 0, 0]) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity, intensity, intensity * 0.97), side: THREE.DoubleSide })
  );
  mesh.position.set(...position);
  mesh.lookAt(...lookAt);
  return mesh;
}

function studioScene() {
  const scene = new THREE.Scene();

  // Warm grey room, darker below, so reflections have a floor/ceiling contrast instead of flat grey.
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vDir;
        void main(){
          float up = vDir.y * .5 + .5;
          vec3 floorC = vec3(.08, .075, .07);
          vec3 wallC = vec3(.26, .25, .23);
          vec3 ceilC = vec3(.30, .30, .29);
          vec3 c = mix(floorC, wallC, smoothstep(.0, .5, up));
          c = mix(c, ceilC, smoothstep(.55, 1., up));
          gl_FragColor = vec4(c, 1.);
        }`
    })
  );
  scene.add(room);

  // The camera looks down at the page from slightly in front, so an up-facing surface mirrors the
  // part of the room that is up and a little behind. Strips placed along that direction draw a crisp
  // highlight line down the length of the capsule and the rail: the shine.
  scene.add(panel(14, 0.5, 14, [0, 8.6, -3]));
  // A second, softer line further forward catches the front curve of the shell.
  scene.add(panel(14, 0.8, 7, [0, 7.2, 4.5]));
  // Broad, dim ceiling so the rest of the top reads as lit, not black.
  scene.add(panel(12, 8, 0.45, [0, 10, 0]));
  // Key strip, upper left: a short vertical streak on the left shoulder.
  scene.add(panel(1.2, 5, 6, [-8, 5, 2]));
  // Fill card, right: lifts the shadow side without flattening it.
  scene.add(panel(4, 5, 1.2, [8, 3, 2]));

  return scene;
}

export function createStudio(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const source = studioScene();
  const environment = pmrem.fromScene(source, 0.02);
  source.traverse(node => {
    node.geometry?.dispose?.();
    node.material?.dispose?.();
  });

  const key = new THREE.DirectionalLight(0xfff3e0, 1.6);
  key.position.set(-4, 7, 5);
  const fill = new THREE.HemisphereLight(0xfffaf2, 0x5a5244, 0.3);
  const rim = new THREE.DirectionalLight(0xe4ecff, 0.9);
  rim.position.set(2, 3, -6);

  return {
    environment: environment.texture,
    environmentIntensity: 1,
    lights: { key, fill, rim },
    base: { key: 1.6, fill: 0.3, rim: 0.9, environment: 1 },
    dispose() {
      environment.dispose();
      pmrem.dispose();
    }
  };
}

/** Renderer settings that keep whites clean and highlights bright without a grey cast. */
export function configureRenderer(renderer) {
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
