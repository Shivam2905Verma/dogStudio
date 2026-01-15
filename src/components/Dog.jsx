import * as THREE from "three";
import {
  OrbitControls,
  useAnimations,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
/*
 * @react-three/drei exists so you don’t have to write common Three.js logic from scratch again and again.
 *like orbit controls model loader , texture loader , already created HDRI light , sun for light and many more
 */

const Dog = () => {
  gsap.registerPlugin(useGSAP());
  gsap.registerPlugin(ScrollTrigger);

  const model = useGLTF("../model/dog.glb");

  useThree(({ camera, scene, gl }) => {
    camera.position.z = 0.6;
    //* Tone maping is for How very bright colors are compressed to fit on the screen
    gl.toneMapping = THREE.ReinhardToneMapping;
    /*
     * by default WebGL canculate light linearly and linear light calculation is good for roughness normalMap and etc
     * Linear light is real and correct for computers, but too intense for human vision,
     * so we compress it using tone mapping and then convert it to sRGB so it looks natural and viewable
     * like a photo of the sun instead of the real sun.
     */
    gl.outputColorSpace = THREE.SRGBColorSpace;
  });

  const { actions } = useAnimations(model.animations, model.scene);

  useEffect(() => {
    actions["Take 001"].play();
  }, [actions]);

  const texture = useTexture({
    normalMap: "../textures/dog_normals.jpg",
    branchMap: "../textures/branches_diffuse.jpg",
    branchNormal: "../textures/branches_normals.jpg",
  });

  texture.normalMap.flipY = false;
  texture.branchMap.flipY = false;
  /*
   * Textures are decoded from sRGB to linear for lighting, tone mapping is applied in linear space,
   * and then the final result is encoded back to sRGB for display.
   *
   * “If the image is already sRGB and looks fine, why don’t we just use it directly? Why decode → calculate → encode again? ”
   * Because lighting math is WRONG in sRGB.

   * If you skip decode/encode:
   * 
   * Lights add incorrectly
   * Shadows are wrong
   * Materials look fake
   * So the pipeline exists only because of math.
   * 
   * sRGB is 0–1 in rendering math, and 0–255 when stored as pixels.
   * internally sRGB color do linear^(1 / gamma) by which sRGB redistributes brightness so dark areas appear brighter and their details become visible to human eyes.
   */
  texture.branchMap.colorSpace = THREE.SRGBColorSpace;

  const [
    mat1,
    mat2,
    mat3,
    mat4,
    mat5,
    mat6,
    mat7,
    mat8,
    mat9,
    mat10,
    mat11,
    mat12,
    mat13,
    mat14,
    mat15,
    mat16,
    mat17,
    mat18,
    mat19,
    mat20,
  ] = useTexture([
    "/matCap/mat-1.png",
    "/matCap/mat-2.png",
    "/matCap/mat-3.png",
    "/matCap/mat-4.png",
    "/matCap/mat-5.png",
    "/matCap/mat-6.png",
    "/matCap/mat-7.png",
    "/matCap/mat-8.png",
    "/matCap/mat-9.png",
    "/matCap/mat-10.png",
    "/matCap/mat-11.png",
    "/matCap/mat-12.png",
    "/matCap/mat-13.png",
    "/matCap/mat-14.png",
    "/matCap/mat-15.png",
    "/matCap/mat-16.png",
    "/matCap/mat-17.png",
    "/matCap/mat-18.png",
    "/matCap/mat-19.png",
    "/matCap/mat-20.png",
  ]).map((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });

  const material = useRef({
    uMatcap1: { value: mat19 },
    uMatcap2: { value: mat2 },
    uProgress: { value: 1.5 },
  });

  const dogMaterial = new THREE.MeshMatcapMaterial({
    normalMap: texture.normalMap,
    matcap: mat2,
  });
  const dogeye = new THREE.MeshMatcapMaterial({
    matcap: mat1,
  });

  const branchMaterial = new THREE.MeshMatcapMaterial({
    normalMap: texture.branchNormal,
    matcap: mat2,
  });

  function onBeforeCompile(shader) {
    shader.uniforms.uMatcapTexture1 = material.current.uMatcap1;
    shader.uniforms.uMatcapTexture2 = material.current.uMatcap2;
    shader.uniforms.uProgress = material.current.uProgress;

    // Store reference to shader uniforms for GSAP animation

    shader.fragmentShader = shader.fragmentShader.replace(
      "void main() {",
      `
        uniform sampler2D uMatcapTexture1;
        uniform sampler2D uMatcapTexture2;
        uniform float uProgress;

        void main() {
        `
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "vec4 matcapColor = texture2D( matcap, uv );",
      `
          vec4 matcapColor1 = texture2D( uMatcapTexture1, uv );
          vec4 matcapColor2 = texture2D( uMatcapTexture2, uv );
          float transitionFactor  = 0.2;
          
          float progress = smoothstep(uProgress - transitionFactor,uProgress, (vViewPosition.x+vViewPosition.y)*0.5 + 0.5);

          vec4 matcapColor = mix(matcapColor2, matcapColor1, progress );
        `
    );
  }

  dogMaterial.onBeforeCompile = onBeforeCompile;
  branchMaterial.onBeforeCompile = onBeforeCompile;

model.scene.traverse((child) => {
  // ✅ Only apply materials to meshes
  if (!child.isMesh) return;

  // 👁️ Eyes
  if (
    child.name.includes("Leye") ||
    child.name.includes("Reye")
  ) {
    child.material = dogeye
  }

  // 🐕 Dog body
  else if (child.name.includes("DOG")) {
    child.material = dogMaterial;
  }

  // 🌿 Branches
  else if (child.name.includes("BRANCHS")) {
    child.material = branchMaterial;
  }
});


  model.scene.scale.set(1.3, 1.3, 1.3);

  const dogmodel = useRef(model);

  useGSAP(() => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: ".section1",
        endTrigger: ".section3",
        start: "top top",
        end: "bottom bottom",
        scrub: 1,
      },
    });

    tl.to(dogmodel.current.scene.position, {
      z: "-=0.7",
      y: "+=0.1",
    })
      .to(dogmodel.current.scene.rotation, {
        x: "+=0.1",
      })
      .to(
        dogmodel.current.scene.rotation,
        {
          y: `-=${Math.PI / 1.15}`,
          x: "+=0.3",
        },
        "third"
      )
      .to(
        dogmodel.current.scene.position,
        {
          x: "-=0.62",
          z: "+=0.25",
          y: "+=0.03",
        },
        "third"
      );
  }, []);

  useEffect(() => {
    document
      .querySelector(`.titleAndDate[img-title="Tomorrowland"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat19;
        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="Navy-Pier"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat8;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="MSI-Chicago"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat9;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="Phone"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat12;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="KIKK"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat10;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="Kennedy"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat8;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.titleAndDate[img-title="Opera"]`)
      .addEventListener("mouseenter", () => {
        material.current.uMatcap1.value = mat13;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
    document
      .querySelector(`.sect2Container`)
      .addEventListener("mouseleave", () => {
        material.current.uMatcap1.value = mat2;

        gsap.to(material.current.uProgress, {
          value: 0.0,
          duration: 0.5,
          onComplete: () => {
            material.current.uMatcap2.value = material.current.uMatcap1.value;
            material.current.uProgress.value = 1.0;
          },
        });
      });
  }, []);

  return (
    <>
      <primitive
        object={model.scene}
        position={[0.25, -0.75, 0]}
        rotation={[-0.05, Math.PI / 6, 0]}
      />
    </>
  );
};

export default Dog;
