import * as THREE from './threejs/build/three.module.js';
import { OrbitControls } from './threejs/examples/jsm/controls/OrbitControls.js';
import { Water } from './threejs/examples/jsm/objects/Water.js';
import { FontLoader } from './threejs/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from './threejs/examples/jsm/geometries/TextGeometry.js';
import { GLTFLoader } from './threejs/examples/jsm/loaders/GLTFLoader.js';
var scene, camera, cameraAbove, renderer, controls, controls2, water, textMesh, panel;
var duck, raycaster, mouse;


const createAmbientLight = () => {
    return new THREE.AmbientLight(0xffffff, 0.3);
}


const createSphere = (radius, x, y, z) => {
    const geometry = new THREE.SphereGeometry(radius);
    const material = new THREE.MeshLambertMaterial({ color: Math.random() * 0xffffff }); 
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.set(x, y, z);
    sphere.castShadow = true;
    sphere.originalY = y; 
    sphere.amp = 2; 
    sphere.speed = 1; 
    scene.add(sphere);
};



const createDirectionalLight = (x, y, z) => {
    const light = new THREE.DirectionalLight(0xffffff, 1);
    // const lightHelper = new THREE.DirectionalLightHelper(light, 50, 0xff0000);
    light.position.set(x, y, z);
    light.target = panel;
    // scene.add(lightHelper);
    light.castShadow = true;
    return light;
}

const createSkyBox = () => {
    let skyBoxImageArray = [];
    let side_1 = new THREE.TextureLoader().load("./asset/skybox/arid2_ft.jpg");
    let side_2 = new THREE.TextureLoader().load("./asset/skybox/arid2_bk.jpg");
    let side_3 = new THREE.TextureLoader().load("./asset/skybox/arid2_up.jpg");
    let side_4 = new THREE.TextureLoader().load("./asset/skybox/arid2_dn.jpg");
    let side_5 = new THREE.TextureLoader().load("./asset/skybox/arid2_rt.jpg");
    let side_6 = new THREE.TextureLoader().load("./asset/skybox/arid2_lf.jpg");
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_1 }));
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_2 }));
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_3 }));
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_4 }));
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_5 }));
    skyBoxImageArray.push(new THREE.MeshBasicMaterial({ map: side_6 }));

    for (let i = 0; i < 6; i++) {
        skyBoxImageArray[i].side = THREE.BackSide;
    }

    let skyboxGeo = new THREE.BoxGeometry(10000, 10000, 10000);
    let skybox = new THREE.Mesh(skyboxGeo, skyBoxImageArray);
    return skybox;
}

const createWater = () => {
    const waterGeometry = new THREE.PlaneGeometry(10000, 10000);
    water = new Water(waterGeometry, {
        textureWidth: 612,
        textureHeight: 612,
        waterNormals: new THREE.TextureLoader().load('./asset/waternormals.jpg', function (texture) {
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        }),
        sunDirection: new THREE.Vector3(0, 1, 0),
        sunColor: 0xffffff,
        waterColor: 0x001e0f,
        distortionScale: 4,
    });
    water.position.y = -20;
    water.rotation.x = -Math.PI * 0.5;
    return water;
};

const create3DText = () => {
    const loader = new FontLoader();
    loader.load('./asset/Roboto_Regular.json', function (font) {
        const geometry = new TextGeometry('Duck\'s Pond', {
            font: font,
            size: 76,
            height: 2,
            curveSegments: 12,
            bevelEnabled: true,
            bevelThickness: 3,
            bevelSize: 0.5,
            bevelSegments: 5
        });

        const material = new THREE.MeshPhongMaterial({ color: 0xffffff });
        textMesh = new THREE.Mesh(geometry, material);
        textMesh.castShadow = true;
        textMesh.position.set(0, 100, -140);
        scene.add(textMesh);
    });
};

const ducks = [];
const angles = [];

var defaultDuck;

const loadGLTFModel = () => {
    const gltfLoader = new GLTFLoader();
    gltfLoader.load('./asset/gltf/scene.gltf', (gltf) => {
        gltf.scene.scale.set(200, 200, 200);
        duck = gltf.scene;
        spawnDefaultDuck();
    });
};

const spawnDefaultDuck = () => {
    defaultDuck = duck.clone();
    defaultDuck.position.set(-200, 0, -50);
    defaultDuck.castShadow = true;
    defaultDuck.receiveShadow = true;
    scene.add(defaultDuck);
    ducks.push(defaultDuck);
    angles.push(0.5);
};

const spawnDuck = () => {
    const newDuck = duck.clone();
    newDuck.position.set(Math.random() * 2500 - 1250, 0, Math.random() * 2500 - 2500);
    newDuck.castShadow = true;
    newDuck.receiveShadow = true;
    scene.add(newDuck);
    ducks.push(newDuck);
    angles.push(Math.random() * Math.PI * 2);
};

const animateDuck = () => {
    ducks.forEach((duck, index) => {
        angles[index] += 0.01;
        duck.position.x += Math.cos(angles[index]) * 0.5;
        duck.position.z += Math.sin(angles[index]) * 0.5;
    });
};

var currentCamera, currentControls;

const switchCamera = () => {
    if (currentCamera === camera) {
        currentCamera = cameraAbove;
        controls.enabled = false;
        controls2.enabled = true;
        currentControls = controls2;
    } else {
        currentCamera = camera;
        controls2.enabled = false;
        controls.enabled = true;
        currentControls = controls;
    }
};

const createPanel = () => {
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/png/4k/wood_floor/wood_floor_diff_4k.png');
    const textureNormal = textureLoader.load('https://dl.polyhaven.org/file/ph-assets/Textures/png/4k/wood_floor/wood_floor_nor_gl_4k.png');
    const geometry = new THREE.BoxGeometry(700, 200, 20);
    const material = new THREE.MeshStandardMaterial({
        color: 0xD2691E,
        map: texture,
        normalMap: textureNormal,
    });
    return new THREE.Mesh(geometry, material);
}

const onMouseMove = (event) => {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1; // Normalized x coordinate
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1; // Normalized y coordinate
};

const init = () => {


    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
    camera.position.set(0, 100, 400);
    cameraAbove = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
    cameraAbove.position.set(0, 500, 0);
    currentCamera = camera;

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);

    panel = createPanel();
    panel.position.set(320, 120, -200);
    panel.receiveShadow = true;
    panel.castShadow = true;
    scene.add(panel);
    
    createSphere(30, 0, -20, 0);
    createSphere(20, 100, -10, 30);
    createSphere(40, 250, -20, 100);
    createSphere(30, 200, -35, -100);
    createSphere(20, 20, -20, 50);


    controls = new OrbitControls(currentCamera, renderer.domElement);
    controls.enabled = true;
    controls.minDistance = 100;
    controls.maxDistance = 1000;
    controls.maxPolarAngle = Math.PI / 2;

    controls2 = new OrbitControls(cameraAbove, renderer.domElement);
    controls2.enabled = false;
    controls2.maxDistance = 1500;
    controls2.minDistance = 100;
    controls2.maxPolarAngle = Math.PI / 2;

    currentControls = controls;

    create3DText();
    const light = createDirectionalLight(350, 200, 50);
    scene.add(light);
    const light2 = createDirectionalLight(50, 250, -225);
    scene.add(light2);
    const ambientLight = createAmbientLight();
    scene.add(ambientLight);
    water = createWater();
    water.receiveShadow = true;
    loadGLTFModel();
    const skybox = createSkyBox();
    scene.add(skybox);
    scene.add(water);

    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();
    window.addEventListener('mousedown', () => {
        spawnDuck();
    });
    window.addEventListener('keydown', (event) => {
        if (event.code === 'Space') {
            switchCamera();
        }
    });
    window.addEventListener('mousemove', onMouseMove);
};

const render = () => {
    requestAnimationFrame(render);
    renderer.setClearColor(0xcfcfcf);
    animation();
    animateDuck();


    if (defaultDuck) { 
        raycaster.setFromCamera(mouse, camera);
        
        const intersects = raycaster.intersectObject(defaultDuck);

        defaultDuck.scale.set(200, 200, 200); 

        if (intersects.length > 0) {
            defaultDuck.scale.set(550, 550, 550); 
        }
    }

    scene.children.forEach((object) => {
        if (object instanceof THREE.Mesh && object.geometry instanceof THREE.SphereGeometry) {
            object.position.y = object.originalY + Math.sin(Date.now() * 0.002 * object.speed) * object.amp;
        }
    });

    currentControls.update();
    renderer.render(scene, currentCamera);
};

const animation = () => {
    water.material.uniforms['time'].value += 0.01;
};

window.onload = () => {
    init();
    render();
};

window.onresize = () => {
    cameraAbove.aspect = window.innerWidth / window.innerHeight;
    cameraAbove.updateProjectionMatrix();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
};
