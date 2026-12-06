import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/shared/ui/screen'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import { resolveImages360, safeJsonForScript } from './vr-tour-utils'

// S3 CORS only allows the web origin; an html-only WebView has origin "null"
// and WebGL then refuses the cross-origin 360 textures.
const VR_WEBVIEW_ORIGIN = 'https://www.th-proptech.store'

export function VrTourScreen(): React.ReactElement {
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams()

  const title = (params.title as string) || 'Căn hộ'
  const images360: string[] = useMemo(
    () => resolveImages360(params.images360),
    [params.images360]
  )

  const [loadError, setLoadError] = useState(false)
  const [retryKey, setRetryKey] = useState(0)
  const onMessage = (e: WebViewMessageEvent): void => {
    if (e.nativeEvent.data.includes('VR_TEXTURE_ERROR')) setLoadError(true)
  }

  // Construct HTML with embedded Three.js script
  const htmlContent = useMemo(() => {
    if (images360.length === 0) return ''
    const imagesJson = safeJsonForScript(images360)
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, viewport-fit=cover">
        <title>360 VR Tour</title>
        <style>
          * { box-sizing: border-box; -webkit-user-select: none; user-select: none; margin: 0; padding: 0; }
          html, body {
            margin: 0;
            padding: 0;
            overflow: hidden;
            background-color: #000000;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            width: 100%;
            height: 100%;
            position: relative;
            touch-action: none;
          }
          #canvas-container {
            width: 100%;
            height: 100%;
            position: absolute;
            top: 0;
            left: 0;
            z-index: 1;
            touch-action: none;
          }
          canvas {
            width: 100% !important;
            height: 100% !important;
            touch-action: none;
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
            cursor: pointer;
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
            background-color: rgba(0, 0, 0, 0.7);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 10;
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.2s ease;
          }
          #loader.visible {
            opacity: 1;
            pointer-events: auto;
          }
          .loader-spinner {
            width: 36px;
            height: 36px;
            border: 3px solid rgba(198, 90, 58, 0.2);
            border-top: 3px solid #c65a3a;
            border-radius: 50%;
            animation: spin 0.8s infinite linear;
            margin-bottom: 10px;
          }
          .loader-text {
            color: #ffffff;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 1.2px;
          }
          /* Room Selector Footer */
          #footer {
            position: absolute;
            bottom: calc(16px + ${insets.bottom}px);
            left: 50%;
            transform: translateX(-50%);
            z-index: 5;
            background: rgba(0, 0, 0, 0.65);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 20px;
            padding: 5px;
            display: flex;
            gap: 4px;
            max-width: 92vw;
            overflow-x: auto;
            scrollbar-width: none;
          }
          #footer::-webkit-scrollbar { display: none; }
          .room-tab {
            padding: 7px 12px;
            border-radius: 14px;
            color: rgba(255, 255, 255, 0.7);
            font-size: 11px;
            font-weight: 600;
            border: none;
            background: transparent;
            cursor: pointer;
            white-space: nowrap;
            transition: all 0.2s ease;
          }
          .room-tab.active {
            background-color: #c65a3a;
            color: #ffffff;
            box-shadow: 0 2px 8px rgba(198, 90, 58, 0.4);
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
          const textureCache = {};

          const container = document.getElementById('canvas-container');
          const hotspotsContainer = document.getElementById('hotspots-container');
          const loader = document.getElementById('loader');
          const footer = document.getElementById('footer');

          function showLoader() {
            if (loader) loader.classList.add('visible');
          }

          function hideLoader() {
            if (loader) loader.classList.remove('visible');
          }

          function loadTexture(url, callback) {
            if (textureCache[url]) {
              hideLoader();
              callback(textureCache[url]);
              return;
            }
            showLoader();

            const loaderObj = new THREE.TextureLoader();
            loaderObj.setCrossOrigin('anonymous');
            loaderObj.load(
              url,
              function(texture) {
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;
                texture.generateMipmaps = false;
                if (renderer) {
                  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
                  texture.anisotropy = Math.min(maxAnisotropy, 8);
                }
                textureCache[url] = texture;
                hideLoader();
                callback(texture);
              },
              undefined,
              function(err) {
                console.error('Failed to load texture', err);
                hideLoader();
                if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'VR_TEXTURE_ERROR' }));
              }
            );
          }

          function switchRoom(index) {
            if (index === currentRoomIndex || index < 0 || index >= images360.length) return;
            const prevInteracting = isUserInteracting;
            isUserInteracting = true;

            loadTexture(images360[index], function(texture) {
              if (sphere && texture) {
                sphere.material.map = texture;
                sphere.material.needsUpdate = true;
              }
              currentRoomIndex = index;
              lon = 0;
              lat = 0;
              updateFooterTabs();
              createHotspots();
              hideLoader();
              isUserInteracting = prevInteracting;
            });
          }

          function updateFooterTabs() {
            const tabs = document.querySelectorAll('.room-tab');
            tabs.forEach(function(tab, idx) {
              if (idx === currentRoomIndex) {
                tab.classList.add('active');
              } else {
                tab.classList.remove('active');
              }
            });
          }

          function createHotspots() {
            if (!hotspotsContainer) return;
            hotspotsContainer.innerHTML = '';
            const spots = ROOM_HOTSPOTS[currentRoomIndex] || [];
            spots.forEach(function(spot) {
              const el = document.createElement('div');
              el.className = 'hotspot';
              el.innerHTML = '<div class="hotspot-tooltip">' + spot.label + '</div><div class="hotspot-btn"><div class="hotspot-icon"></div></div>';
              el.onclick = function(e) {
                e.stopPropagation();
                switchRoom(spot.targetIndex);
              };
              el.dataset.yaw = spot.yaw;
              el.dataset.pitch = spot.pitch;
              hotspotsContainer.appendChild(el);
            });
          }

          function updateHotspots() {
            const spots = document.querySelectorAll('.hotspot');
            spots.forEach(function(el) {
              const yaw = parseFloat(el.dataset.yaw) || 0;
              const pitch = parseFloat(el.dataset.pitch) || 0;
              const phiSpot = THREE.MathUtils.degToRad(90 - pitch);
              const thetaSpot = THREE.MathUtils.degToRad(yaw);

              const pos = new THREE.Vector3(
                500 * Math.sin(phiSpot) * Math.cos(thetaSpot),
                500 * Math.cos(phiSpot),
                500 * Math.sin(phiSpot) * Math.sin(thetaSpot)
              );

              pos.project(camera);

              if (pos.z > 1) {
                el.style.display = 'none';
              } else {
                el.style.display = 'flex';
                const x = (pos.x * 0.5 + 0.5) * window.innerWidth;
                const y = (-(pos.y * 0.5) + 0.5) * window.innerHeight;
                el.style.left = x + 'px';
                el.style.top = y + 'px';
              }
            });
          }

          function getPos(e) {
            if (e.touches && e.touches.length > 0) {
              return { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
            return { x: e.clientX, y: e.clientY };
          }

          function onDown(e) {
            isUserInteracting = true;
            const p = getPos(e);
            onPointerDownPointerX = p.x;
            onPointerDownPointerY = p.y;
            onPointerDownLon = lon;
            onPointerDownLat = lat;
          }

          function onMove(e) {
            if (!isUserInteracting) return;
            const p = getPos(e);
            lon = (onPointerDownPointerX - p.x) * 0.2 + onPointerDownLon;
            lat = (p.y - onPointerDownPointerY) * 0.2 + onPointerDownLat;
          }

          function onUp() {
            isUserInteracting = false;
          }

          function onWindowResize() {
            if (!camera || !renderer) return;
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
          }

          function init() {
            // 1. Setup Scene & Camera
            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 1, 1100);

            // 2. Setup WebGL Renderer
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            renderer.setSize(window.innerWidth, window.innerHeight);
            container.appendChild(renderer.domElement);

            // 3. Setup Sphere Geometry (inverted)
            const geometry = new THREE.SphereGeometry(500, 60, 40);
            geometry.scale(-1, 1, 1);

            // Load initial texture
            loadTexture(images360[currentRoomIndex], function(texture) {
              const material = new THREE.MeshBasicMaterial({ map: texture });
              sphere = new THREE.Mesh(geometry, material);
              scene.add(sphere);
              hideLoader();
              createHotspots();
              animate();
            });

            // Create Footer tabs
            if (footer) {
              images360.forEach(function(_, idx) {
                const btn = document.createElement('button');
                btn.className = 'room-tab' + (idx === currentRoomIndex ? ' active' : '');
                btn.innerText = ROOM_LABELS[idx] || ('Phòng ' + (idx + 1));
                btn.onclick = function() { switchRoom(idx); };
                footer.appendChild(btn);
              });
            }

            // Mobile Touch and Pointer Interactions
            container.addEventListener('pointerdown', onDown, { passive: false });
            container.addEventListener('pointermove', onMove, { passive: false });
            container.addEventListener('pointerup', onUp, { passive: false });
            container.addEventListener('touchstart', onDown, { passive: false });
            container.addEventListener('touchmove', onMove, { passive: false });
            container.addEventListener('touchend', onUp, { passive: false });
            window.addEventListener('resize', onWindowResize);
          }

          function animate() {
            requestAnimationFrame(animate);

            if (!isUserInteracting) {
              lon += 0.08; // Smooth auto rotation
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

          window.onload = function() {
            init();
          };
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
      <View
        style={{ top: Math.max(insets.top + 8, 20) }}
        className="absolute left-5 right-5 z-20 flex-row items-center gap-3"
      >
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-black/45 active:bg-black/60 shadow-md"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <View className="bg-black/45 px-3.5 py-2 rounded-full border border-white/10 flex-1 flex-row items-center">
          <Text
            numberOfLines={1}
            className="font-display font-bold text-xs text-white"
          >
            VR 360° Tour - {title}
          </Text>
        </View>
      </View>

      {/* Main WebView Panorama Simulator */}
      <View className="flex-1 bg-black">
        {loadError ? (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            <Text className="text-center text-sm font-bold text-white">
              Không tải được ảnh 360°
            </Text>
            <Button
              onPress={() => {
                setLoadError(false)
                setRetryKey(k => k + 1)
              }}
            >
              Thử lại
            </Button>
          </View>
        ) : (
          <WebView
            key={retryKey}
            onMessage={onMessage}
            onShouldStartLoadWithRequest={req =>
              req.url.startsWith('about:blank') ||
              req.url === VR_WEBVIEW_ORIGIN ||
              req.url === `${VR_WEBVIEW_ORIGIN}/`
            }
            originWhitelist={['about:blank', VR_WEBVIEW_ORIGIN]}
            source={{ html: htmlContent, baseUrl: VR_WEBVIEW_ORIGIN }}
            className="flex-1"
            style={{ backgroundColor: '#000000' }}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            allowsLinkPreview={false}
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
          />
        )}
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
