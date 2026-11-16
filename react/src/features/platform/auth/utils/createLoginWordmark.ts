import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhongMaterial,
  Path,
  Shape
} from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import typeface from '@features/platform/auth/constants/loginTypeface.json';

function gradient(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const blue = new Color('#657bd0');
  const teal = new Color('#16c7ca');
  const color = new Color();
  for (let i = 0; i < positions.count; i++) {
    color
      .copy(blue)
      .lerp(teal, (positions.getX(i) - box.min.x) / Math.max(1, box.max.x - box.min.x));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

function roundedPath<T extends Path>(path: T, width: number, height: number, radius: number): T {
  const x = -width / 2,
    y = -height / 2;
  path.moveTo(x + radius, y);
  path.lineTo(x + width - radius, y);
  path.quadraticCurveTo(x + width, y, x + width, y + radius);
  path.lineTo(x + width, y + height - radius);
  path.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  path.lineTo(x + radius, y + height);
  path.quadraticCurveTo(x, y + height, x, y + height - radius);
  path.lineTo(x, y + radius);
  path.quadraticCurveTo(x, y, x + radius, y);
  return path;
}

function keyboardBox(
  parts: BufferGeometry[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  depth: number
) {
  const geometry = new BoxGeometry(w, h, depth).toNonIndexed();
  geometry.translate(x, y, z);
  geometry.rotateX(0.6);
  geometry.translate(-235, -124, 38);
  parts.push(geometry);
}

/** Stacked brand lettering beside a desktop monitor, stand, and separate keyboard. */
export function createLoginWordmark(lowPower: boolean) {
  const mesh = new Group();
  const geometries: BufferGeometry[] = [];
  const materials: MeshPhongMaterial[] = [];
  const font = new FontLoader().parse(typeface);
  const front = new MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: '#487d91' });
  const sides = new MeshPhongMaterial({ color: '#1b7189', shininess: 40 });
  materials.push(front, sides);

  for (const [label, y] of [
    ['MIB', 72],
    ['POS', -72]
  ] as const) {
    const geometry = new TextGeometry(label, {
      font,
      size: 110,
      depth: 52,
      curveSegments: lowPower ? 3 : 5,
      bevelEnabled: true,
      bevelThickness: 3,
      bevelSize: 2.5,
      bevelSegments: 1,
      steps: 1
    });
    geometry.center();
    gradient(geometry);
    const row = new Mesh(geometry, [front, sides]);
    const box = geometry.boundingBox!;
    row.scale.x = 330 / (box.max.x - box.min.x);
    row.position.set(45, y, 0);
    mesh.add(row);
    geometries.push(geometry);
  }

  const darkParts: BufferGeometry[] = [];
  const whiteParts: BufferGeometry[] = [];
  const screenParts: BufferGeometry[] = [];
  const accentParts: BufferGeometry[] = [];
  function panel(
    parts: BufferGeometry[],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    radius: number,
    outline = 0,
    depth = 10
  ) {
    const shape = roundedPath(new Shape(), w, h, radius);
    if (outline)
      shape.holes.push(
        roundedPath(new Path(), w - outline * 2, h - outline * 2, Math.max(1, radius - outline))
      );
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: lowPower ? 2 : 4,
      steps: 1
    });
    geometry.translate(x, y, z);
    parts.push(geometry);
  }
  // Landscape monitor body and inset glass, rather than overlapping tall frames.
  panel(darkParts, -235, 40, -12, 190, 128, 10, 0, 34);
  panel(screenParts, -235, 43, 23, 166, 99, 5, 0, 3);
  panel(accentParts, -235, 77, 27, 145, 4, 1, 0, 1);
  panel(accentParts, -296, 41, 27, 16, 45, 2, 0, 1);
  for (let row = 0; row < 3; row++) {
    panel(accentParts, -229, 56 - row * 17, 27, 85 - row * 13, 5, 1, 0, 1);
  }
  panel(whiteParts, -235, -14, 25, 5, 3, 1, 0, 2);
  // Wide foot and visible neck make the desktop silhouette unmistakable.
  panel(darkParts, -235, -54, -6, 20, 58, 4, 0, 24);
  panel(darkParts, -235, -88, -8, 100, 14, 6, 0, 48);

  keyboardBox(darkParts, 0, 0, 0, 190, 10, 60);
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 12; column++) {
      keyboardBox(whiteParts, -80 + column * 14.5, 7, -20 + row * 13, 10, 3, 8);
    }
  }
  keyboardBox(whiteParts, 0, 7, 20, 75, 3, 8);
  for (const x of [-80, -64, 64, 80]) keyboardBox(whiteParts, x, 7, 20, 11, 3, 8);

  function mergeParts(parts: BufferGeometry[], color: string) {
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) return;
    const material = new MeshPhongMaterial({ color, shininess: 45 });
    geometries.push(geometry);
    materials.push(material);
    mesh.add(new Mesh(geometry, material));
  }
  mergeParts(darkParts, '#587fa7');
  mergeParts(screenParts, '#092e40');
  mergeParts(accentParts, '#51b8bf');
  mergeParts(whiteParts, '#e7fbff');
  const bounds = new Box3().setFromObject(mesh);
  const width = bounds.max.x - bounds.min.x;
  const centerX = (bounds.max.x + bounds.min.x) / 2;
  const centerY = (bounds.max.y + bounds.min.y) / 2;
  for (const child of mesh.children) {
    child.position.x -= centerX;
    child.position.y -= centerY;
  }
  mesh.position.set(0, 30, -120);
  return {
    mesh,
    width,
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
    }
  };
}
