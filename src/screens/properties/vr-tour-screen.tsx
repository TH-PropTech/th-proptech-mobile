import { useMemo } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'

export function VrTourScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams()

  const title = (params.title as string) || 'Căn hộ'
  const images360: string[] = useMemo(() => {
    try {
      if (params.images360) {
        return JSON.parse(params.images360 as string) as string[]
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Failed to parse images360 from params', e)
    }
    return []
  }, [params.images360])

  // Construct HTML with embedded Three.js script
  const htmlContent = useMemo(() => {
    if (images360.length === 0) return ''
    const imagesJson = JSON.stringify(images360)
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, viewport-fit=cover">
        <title>360 VR Tour</title>
        <style>
          * { box-sizing: border-box; -webkit-user-select: none; user-select: none; }
          body {
            margin: 0;
            overflow: hidden;
            background-color: #000000;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          }
          #canvas-container {
            width: 100vw;
            height: 100vh;
            position: absolute;
            top: 0;
            left: 0;
            z-index: 1;
          }
          /* Hotspots container */
          #hotspots-container {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 2;
          }
          .hotspot {
            position: absolute;
            pointer-events: auto;
            transform: translate(-50%, -50%);
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .hotspot-tooltip {
            background: rgba(0, 0, 0, 0.8);
            color: #ffffff;
            font-size: 10px;
            font-weight: bold;
            padding: 4px 10px;
            border-radius: 6px;
            white-space: nowrap;
            border: 1px rgba(255, 255, 255, 0.1) solid;
            margin-bottom: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          }
          .hotspot-btn {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background-color: #c65a3a;
            border: 2px solid #ffffff;
            position: relative;
            box-shadow: 0 4px 10px rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .hotspot-btn::after {
            content: '';
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            border-radius: 50%;
            background-color: rgba(198, 90, 58, 0.4);
            animation: pulse 1.8s infinite ease-in-out;
            z-index: -1;
          }
          .hotspot-icon {
            width: 16px;
            height: 16px;
            border: 2px solid white;
            border-top-color: transparent;
            border-radius: 50%;
            animation: spin 3s infinite linear;
          }
          @keyframes pulse {
            0% { transform: scale(1); opacity: 1; }
            100% { transform: scale(1.6); opacity: 0; }
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          /* Loader */
           #loader {
             position: absolute;
             top: 0; left: 0; right: 0; bottom: 0;
             background-color: #000000;
             display: flex;
             flex-direction: column;
             align-items: center;
             justify-content: center;
             z-index: 10;
             opacity: 0;
             pointer-events: none;
             transition: opacity 0.3s ease;
           }
          #loader.visible {
            opacity: 1;
            pointer-events: auto;
          }
          .loader-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid rgba(198, 90, 58, 0.2);
            border-top: 4px solid #c65a3a;
            border-radius: 50%;
            animation: spin 1s infinite linear;
            margin-bottom: 12px;
          }
          .loader-text {
            color: #ffffff;
            font-size: 11px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 1.5px;
          }
          /* Room Selector Footer */
          #footer {
            position: absolute;
            bottom: calc(20px + ${insets.bottom}px);
            left: 50%;
            transform: translateX(-50%);
            z-index: 5;
            background: rgba(0, 0, 0, 0.65);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 20px;
            padding: 6px;
            display: flex;
            gap: 6px;
            max-width: 90vw;
            overflow-x: auto;
            scrollbar-width: none;
          }
          #footer::-webkit-scrollbar { display: none; }
          .room-tab {
            padding: 8px 14px;
            border-radius: 14px;
            color: rgba(255, 255, 255, 0.6);
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 1px;
            white-space: nowrap;
            border: none;
            background: transparent;
            outline: none;
            transition: all 0.2s ease;
          }
          .room-tab.active {
            background-color: #c65a3a;
            color: #ffffff;
            box-shadow: 0 4px 10px rgba(198, 90, 58, 0.3);
          }
        </style>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
      </head>
      <body>
        <div id="canvas-container"></div>
        <div id="hotspots-container"></div>
        <div id="loader" class="visible">
          <div class="loader-spinner"></div>
          <div class="loader-text">Đang tải 3D...</div>
        </div>
        <div id="footer"></div>

        <script>
          const images360 = ${imagesJson};
          const ROOM_LABELS = ['Phòng khách', 'Phòng ngủ', 'Phòng vệ sinh', 'Phòng bếp', 'Ban công'];
          const ROOM_HOTSPOTS = {
            0: [
              { targetIndex: 1, label: 'Phòng ngủ', yaw: 45, pitch: -5 },
              { targetIndex: 3, label: 'Phòng bếp', yaw: -60, pitch: -5 }
            ],
            1: [
              { targetIndex: 0, label: 'Phòng khách', yaw: 230, pitch: -5 },
              { targetIndex: 2, label: 'Phòng vệ sinh', yaw: 120, pitch: -10 }
            ],
            2: [
              { targetIndex: 1, label: 'Phòng ngủ', yaw: 300, pitch: -5 }
            ],
            3: [
              { targetIndex: 0, label: 'Phòng khách', yaw: 120, pitch: -5 },
              { targetIndex: 4, label: 'Ban công', yaw: -80, pitch: -5 }
            ],
            4: [
              { targetIndex: 3, label: 'Phòng bếp', yaw: 100, pitch: -5 }
            ]
          };

           let currentRoomIndex = 0;
           let scene, camera, renderer, sphere;
           let isUserInteracting = false;
           let onPointerDownPointerX = 0, onPointerDownPointerY = 0;
           let onPointerDownLon = 0, onPointerDownLat = 0;
           let lon = 0, lat = 0;
           let phi = 0, theta = 0;
 
           const container = document.getElementById('canvas-container');
           const hotspotsContainer = document.getElementById('hotspots-container');
           const loader = document.getElementById('loader');
           const footer = document.getElementById('footer');
 
           function init() {
             // 1. Setup Scene & Camera
             scene = new THREE.Scene();
             camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 1, 1100);
 
             // 2. Setup WebGL Renderer
             renderer = new THREE.WebGLRenderer({ antialias: true });
             renderer.setPixelRatio(window.devicePixelRatio);
             renderer.setSize(window.innerWidth, window.innerHeight);
             renderer.outputEncoding = THREE.sRGBEncoding;
             container.appendChild(renderer.domElement);
 
             // 3. Setup Sphere Geometry (inverted)
             const geometry = new THREE.SphereGeometry(500, 60, 40);
             geometry.scale(-1, 1, 1);
 
             // Load initial texture
             loadTexture(images360[currentRoomIndex], (texture) => {
               const material = new THREE.MeshBasicMaterial({ map: texture });
               sphere = new THREE.Mesh(geometry, material);
               scene.add(sphere);
               hideLoader();
               animate();
             });

            // Create Footer tabs
            images360.forEach((_, idx) => {
              const btn = document.createElement('button');
              btn.className = 'room-tab' + (idx === currentRoomIndex ? ' active' : '');
              btn.innerText = ROOM_LABELS[idx] || ('Phòng ' + (idx + 1));
              btn.onclick = () => switchRoom(idx);
              footer.appendChild(btn);
            });

            // Interactions
            container.addEventListener('pointerdown', onPointerDown);
            container.addEventListener('pointermove', onPointerMove);
            container.addEventListener('pointerup', onPointerUp);
            window.addEventListener('resize', onWindowResize);
          }

           function loadTexture(url, callback) {
               showLoader();

               const loaderObj = new THREE.TextureLoader();
               loaderObj.load(url, (texture) => {
                 // Quality settings to make image look less blurry
                 texture.minFilter = THREE.LinearFilter;
                 texture.magFilter = THREE.LinearFilter;
                 texture.generateMipmaps = false;
                 texture.encoding = THREE.sRGBEncoding;
                 if (renderer) {
                   const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
                   texture.anisotropy = Math.min(maxAnisotropy, 16);
                   renderer.initTexture(texture);
                 }

                 callback(texture);
               }, undefined, (err) => {
                 console.error('Failed to load texture', err);
                 hideLoader();
               });
             }

             function showLoader() {
               loader.classList.add('visible');
             }

             function hideLoader() {
               loader.classList.remove('visible');
             }

             function switchRoom(index) {
               if (index === currentRoomIndex) return;
               const prevInteracting = isUserInteracting;
               isUserInteracting = true; // Lock interaction during transition

               const startTime = Date.now();

               loadTexture(images360[index], (texture) => {
                 if (sphere) {
                   const oldTexture = sphere.material.map;
                   sphere.material.map = texture;
                   sphere.material.needsUpdate = true;
                   if (oldTexture) oldTexture.dispose();
                 }
                 currentRoomIndex = index;
                 lon = 0;
                 lat = 0;
                 updateFooterTabs();

                 const elapsed = Date.now() - startTime;
                 const delay = Math.max(0, 2500 - elapsed);
                 setTimeout(() => {
                   hideLoader();
                   isUserInteracting = prevInteracting;
                 }, delay);
               });
             }

           function animate() {
            requestAnimationFrame(animate);

            if (!isUserInteracting) {
              lon += 0.06;
            }

            lat = Math.max(-85, Math.min(85, lat));
            phi = THREE.MathUtils.degToRad(90 - lat);
            theta = THREE.MathUtils.degToRad(lon);

            const target = new THREE.Vector3();
            target.x = 500 * Math.sin(phi) * Math.cos(theta);
            target.y = 500 * Math.cos(phi);
            target.z = 500 * Math.sin(phi) * Math.sin(theta);
            camera.lookAt(target);

            renderer.render(scene, camera);
            updateHotspots();
          }

          init();
        </script>
      </body>
      </html>
    `
  }, [images360, insets.bottom])

  // If there are no images, show error screen
  if (images360.length === 0) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center bg-bg gap-3 px-6">
          <Text className="font-display font-bold text-lg text-fg">
            Không tìm thấy ảnh 360°
          </Text>
          <Button onPress={() => router.back()}>Quay lại</Button>
        </View>
      </Screen>
    )
  }

  return (
    <Screen scroll={false} padded={false}>
      {/* Header Overlay */}
      <View className="absolute left-5 top-14 z-20 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <View className="bg-black/45 px-3.5 py-2 rounded-full border border-white/10">
          <Text className="font-display font-bold text-xs text-white">
            VR 360° Tour - {title}
          </Text>
        </View>
      </View>

      {/* Main WebView Panorama Simulator */}
      <View className="flex-1 bg-black">
        <WebView
          originWhitelist={['*']}
          source={{ html: htmlContent }}
          className="flex-1"
          style={{ backgroundColor: '#000000' }}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsLinkPreview={false}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
        />
      </View>
    </Screen>
  )
}

// Simple Button fallback to avoid typecheck issues
function Button({
  onPress,
  children,
}: {
  onPress: () => void
  children: string
}): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      className="bg-primary px-5 py-3 rounded-xl active:opacity-85"
    >
      <Text className="text-white font-semibold text-xs uppercase tracking-wider">
        {children}
      </Text>
    </Pressable>
  )
}
