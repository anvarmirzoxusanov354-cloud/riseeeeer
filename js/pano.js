window.RISER = window.RISER || {};

window.RISER.initPano = function initPano() {
  const panoViewer = document.getElementById('panoViewer');
  const panoCanvas = document.getElementById('panoCanvas');
  const panoRoomTitle = document.getElementById('panoRoomTitle');
  const panoRoomSub = document.getElementById('panoRoomSub');
  const panoAutoBtn = document.getElementById('panoAutoBtn');
  const panoDegText = document.getElementById('panoDegText');
  const panoCompassFill = document.getElementById('panoCompassFill');
  
  let gl = null;
  let glProg = null;
  let uRes = null, uYaw = null, uPitch = null, uFov = null, uTex = null;
  const texCache = {};
  const imgCache = {};
  let use2DFallback = false;
  let ctx2d = null;
  let activeImg2d = null;
  
  let panoOpen = false;
  let panoRoom = 'video';
  let yaw = 0;            // radians
  let pitch = 0;          // radians (-0.85 .. 0.85)
  let fov = 1.28;         // radians (~73 deg, range 0.65..1.65)
  let targetFov = 1.28;
  let velYaw = 0;
  let velPitch = 0;
  let dragging = false;
  let lastX = 0, lastY = 0;
  let autoRotate = true;
  let rafId = null;
  
  function initWebGL() {
    try {
      gl = panoCanvas.getContext('webgl', { antialias: true, powerPreference: 'high-performance' })
        || panoCanvas.getContext('experimental-webgl');
      if (!gl) throw new Error('No WebGL');
  
      const vsSrc = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;
      const fsSrc = `
        precision highp float;
        varying vec2 vUv;
        uniform vec2 uRes;
        uniform float uYaw;
        uniform float uPitch;
        uniform float uFov;
        uniform sampler2D uTex;
  
        const float PI = 3.14159265359;
  
        void main() {
          float aspect = uRes.x / max(uRes.y, 1.0);
          float halfH = tan(uFov * 0.5);
          vec3 dir = normalize(vec3(vUv.x * aspect * halfH, vUv.y * halfH, 1.0));
  
          // Rotate by pitch (X-axis)
          float cp = cos(uPitch);
          float sp = sin(uPitch);
          dir = vec3(
            dir.x,
            dir.y * cp - dir.z * sp,
            dir.y * sp + dir.z * cp
          );
  
          // Rotate by yaw (Y-axis)
          float cy = cos(uYaw);
          float sy = sin(uYaw);
          dir = vec3(
            dir.x * cy + dir.z * sy,
            dir.y,
            -dir.x * sy + dir.z * cy
          );
  
          // True spherical equirectangular projection
          float lon = atan(dir.x, dir.z);
          float lat = asin(clamp(dir.y, -1.0, 1.0));
          vec2 uv = vec2(fract(lon / (2.0 * PI) + 0.5), 0.5 - lat / PI);
  
          // Clamp vertical pole slightly to avoid harsh zenith pinching
          uv.y = clamp(uv.y, 0.002, 0.998);
          gl_FragColor = texture2D(uTex, uv);
        }
      `;
  
      function compile(type, source) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, source);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(sh));
        }
        return sh;
      }
  
      glProg = gl.createProgram();
      gl.attachShader(glProg, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(glProg, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(glProg);
      if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(glProg));
      }
      gl.useProgram(glProg);
  
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(glProg, 'aPos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  
      uRes = gl.getUniformLocation(glProg, 'uRes');
      uYaw = gl.getUniformLocation(glProg, 'uYaw');
      uPitch = gl.getUniformLocation(glProg, 'uPitch');
      uFov = gl.getUniformLocation(glProg, 'uFov');
      uTex = gl.getUniformLocation(glProg, 'uTex');
      use2DFallback = false;
    } catch (err) {
      use2DFallback = true;
      ctx2d = panoCanvas.getContext('2d');
    }
  }
  
  function uploadTexture(key, img) {
    if (use2DFallback || !gl) return;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL tex error');
      texCache[key] = tex;
    } catch (err) {
      use2DFallback = true;
      if (!ctx2d) ctx2d = panoCanvas.getContext('2d');
    }
  }
  
  function resizePano() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(window.innerWidth * dpr);
    const h = Math.floor(window.innerHeight * dpr);
    panoCanvas.width = w;
    panoCanvas.height = h;
    if (!use2DFallback && gl) {
      gl.viewport(0, 0, w, h);
    }
  }
  
  function updateCompass() {
    if (!panoDegText || !panoCompassFill) return;
    const deg = Math.round((((yaw * 180 / Math.PI) % 360) + 360) % 360);
    panoDegText.textContent = `${deg}°`;
    panoCompassFill.style.left = `${(deg / 360) * 34}px`;
  }
  
  function drawPano() {
    if (!panoOpen) return;
    fov += (targetFov - fov) * 0.14;
    pitch = Math.max(-0.78, Math.min(0.78, pitch));
    updateCompass();
  
    if (!use2DFallback && gl) {
      gl.clearColor(0.035, 0.055, 0.09, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const tex = texCache[panoRoom];
      if (tex) {
        gl.useProgram(glProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(uTex, 0);
        gl.uniform2f(uRes, panoCanvas.width, panoCanvas.height);
        gl.uniform1f(uYaw, yaw);
        gl.uniform1f(uPitch, pitch);
        gl.uniform1f(uFov, fov);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    } else if (ctx2d && activeImg2d && activeImg2d.complete) {
      const w = panoCanvas.width;
      const h = panoCanvas.height;
      ctx2d.fillStyle = '#090E17';
      ctx2d.fillRect(0, 0, w, h);
      const normYaw = (((yaw / (Math.PI * 2)) % 1) + 1) % 1;
      const z = 1.65 / fov;
      const scale = (h * 1.15 * z) / activeImg2d.naturalHeight;
      const drawW = activeImg2d.naturalWidth * scale;
      const drawH = activeImg2d.naturalHeight * scale;
      let x = -(normYaw * drawW) % drawW;
      if (x > 0) x -= drawW;
      const y = (h - drawH) * 0.5 + (pitch * h * 0.45);
      while (x < w) {
        ctx2d.drawImage(activeImg2d, x, y, drawW + 1, drawH);
        x += drawW;
      }
    }
  }
  
  function panoLoop() {
    if (!panoOpen) return;
    if (!dragging) {
      if (Math.abs(velYaw) > 0.00015 || Math.abs(velPitch) > 0.00015) {
        yaw += velYaw;
        pitch += velPitch;
        velYaw *= 0.92;
        velPitch *= 0.9;
      } else if (autoRotate) {
        yaw += 0.0022;
      }
    }
    drawPano();
    rafId = requestAnimationFrame(panoLoop);
  }
  
  function loadPanoRoom(key) {
    const meta = window.RISER.PANO_DATA[key];
    if (!meta) return;
    panoRoom = key;
    window.RISER.currentZoneKey = key;
    panoRoomTitle.textContent = meta.title;
    panoRoomSub.textContent = meta.sub;
    document.querySelectorAll('.pano-room-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.panoRoom === key);
    });
    yaw = 0;
    pitch = 0;
    velYaw = 0;
    velPitch = 0;
    targetFov = 1.28;
  
    if (imgCache[key]) {
      activeImg2d = imgCache[key];
      if (!texCache[key] && imgCache[key].complete) {
        uploadTexture(key, imgCache[key]);
      }
    } else {
      const im = new Image();
      im.onload = () => {
        uploadTexture(key, im);
        if (panoRoom === key) {
          activeImg2d = im;
          drawPano();
        }
      };
      im.src = meta.src;
      imgCache[key] = im;
      activeImg2d = im;
    }
  }
  
  function openPano(key) {
    closeModal('zoneModal');
    if (!gl && !use2DFallback) initWebGL();
    panoOpen = true;
    resizePano();
    loadPanoRoom(key || window.RISER.currentZoneKey || 'video');
    panoViewer.classList.add('open');
    if (!rafId) rafId = requestAnimationFrame(panoLoop);
  }
  
  function closePano() {
    panoOpen = false;
    panoViewer.classList.remove('open');
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }
  
  document.getElementById('zone360Btn').addEventListener('click', () => {
    openPano(window.RISER.currentZoneKey || 'video');
  });
  document.getElementById('panoCloseBtn').addEventListener('click', closePano);
  document.getElementById('panoOrderBtn').addEventListener('click', () => {
    closePano();
    if (window.RISER.ZONES[panoRoom]) {
      document.getElementById('clientService').value = window.RISER.ZONES[panoRoom].service;
    }
    window.RISER.openModal('briefModal');
  });
  
  document.querySelectorAll('.pano-room-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadPanoRoom(btn.dataset.panoRoom));
  });
  
  panoAutoBtn.addEventListener('click', () => {
    autoRotate = !autoRotate;
    panoAutoBtn.classList.toggle('active', autoRotate);
  });
  
  document.getElementById('panoZoomInBtn').addEventListener('click', () => {
    targetFov = Math.max(0.68, targetFov - 0.16);
  });
  document.getElementById('panoZoomOutBtn').addEventListener('click', () => {
    targetFov = Math.min(1.62, targetFov + 0.16);
  });
  
  panoCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    velYaw = 0;
    velPitch = 0;
    panoCanvas.setPointerCapture(e.pointerId);
  });
  panoCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const sens = fov * 0.0024;
    yaw -= dx * sens;
    pitch += dy * sens;
    velYaw = -dx * sens * 0.6;
    velPitch = dy * sens * 0.45;
  });
  panoCanvas.addEventListener('pointerup', () => { dragging = false; });
  panoCanvas.addEventListener('pointercancel', () => { dragging = false; });
  
  panoCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetFov = Math.max(0.68, Math.min(1.62, targetFov + e.deltaY * 0.001));
  }, { passive: false });
  
  panoCanvas.addEventListener('dblclick', () => {
    if (!document.fullscreenElement && panoViewer.requestFullscreen) {
      panoViewer.requestFullscreen().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  });
  
  window.addEventListener('resize', () => { if (panoOpen) resizePano(); });
  document.addEventListener('keydown', (e) => {
    if (!panoOpen) return;
    if (e.key === 'Escape') { closePano(); return; }
    const step = 0.14;
    if (e.key === 'ArrowLeft') { e.preventDefault(); yaw -= step; velYaw = 0; }
    else if (e.key === 'ArrowRight') { e.preventDefault(); yaw += step; velYaw = 0; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pitch = Math.min(0.78, pitch + step * 0.7); velPitch = 0; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); pitch = Math.max(-0.78, pitch - step * 0.7); velPitch = 0; }
  });
};
