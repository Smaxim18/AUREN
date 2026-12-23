// ===== Existing UI logic =====
    const body = document.body;
    const header = document.getElementById('header');
    const menuBtn = document.getElementById('menu-btn');
    const mobileNav = document.getElementById('mobile-nav');

    if (menuBtn) {
      menuBtn.addEventListener('click', () => {
        const isOpen = body.classList.toggle('nav-open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
        menuBtn.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
      });
    }

    if (mobileNav) {
      mobileNav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          body.classList.remove('nav-open');
          menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.setAttribute('aria-label', 'Открыть меню');
        });
      });
    }

    const onScroll = () => {
      if (!header) return;
      header.classList.toggle('scrolled', window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && body.classList.contains('nav-open')) {
        body.classList.remove('nav-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // ===== Three.js Particle Field =====
    (function () {
      const canvas = document.getElementById('webgl-bg');
      if (!canvas || typeof THREE === 'undefined') {
        console.warn('Three.js or canvas missing');
        return;
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 60;

      const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x000000, 0);

      // Soft circle texture for points
      function createCircleTexture() {
        const size = 128;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.25, 'rgba(255,255,255,0.6)');
        g.addColorStop(0.55, 'rgba(255,255,255,0.15)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
        const tex = new THREE.CanvasTexture(c);
        tex.needsUpdate = true;
        return tex;
      }

      const COUNT = 180;
      const positions = new Float32Array(COUNT * 3);
      const velocities = [];
      const phases = new Float32Array(COUNT);
      const baseSizes = new Float32Array(COUNT);

      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        // spread in a wide volume
        positions[i3]     = (Math.random() - 0.5) * 90;
        positions[i3 + 1] = (Math.random() - 0.5) * 55;
        positions[i3 + 2] = (Math.random() - 0.5) * 40;
        velocities.push({
          x: (Math.random() - 0.5) * 0.015,
          y: (Math.random() - 0.5) * 0.015,
          z: (Math.random() - 0.5) * 0.008
        });
        phases[i] = Math.random() * Math.PI * 2;
        baseSizes[i] = 0.6 + Math.random() * 1.8;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(baseSizes, 1));

      // Custom shader for soft glowing points with pulse
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uTexture: { value: createCircleTexture() },
          uColor: { value: new THREE.Color(0.32, 0.95, 0.52) },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
        },
        vertexShader: `
          attribute float aPhase;
          attribute float aSize;
          uniform float uTime;
          uniform float uPixelRatio;
          varying float vAlpha;
          void main() {
            vec3 pos = position;
            float pulse = 0.75 + 0.25 * sin(uTime * 0.7 + aPhase);
            vAlpha = 0.35 + 0.35 * pulse;
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_PointSize = aSize * pulse * uPixelRatio * (180.0 / -mvPosition.z);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform sampler2D uTexture;
          uniform vec3 uColor;
          varying float vAlpha;
          void main() {
            vec4 tex = texture2D(uTexture, gl_PointCoord);
            float a = tex.a * vAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(uColor, a);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      // Mouse interaction (normalized -1..1)
      const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
      window.addEventListener('mousemove', (e) => {
        mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
      }, { passive: true });

      window.addEventListener('mouseleave', () => {
        mouse.targetX = 0;
        mouse.targetY = 0;
      });

      function onResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      }
      window.addEventListener('resize', onResize);

      const clock = new THREE.Clock();
      const posAttr = geometry.attributes.position;

      function animate() {
        requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        material.uniforms.uTime.value = t;

        // smooth mouse
        mouse.x += (mouse.targetX - mouse.x) * 0.04;
        mouse.y += (mouse.targetY - mouse.y) * 0.04;

        // gentle camera parallax
        camera.position.x += (mouse.x * 4 - camera.position.x) * 0.03;
        camera.position.y += (mouse.y * 2.5 - camera.position.y) * 0.03;
        camera.lookAt(0, 0, 0);

        // move particles + mild mouse repulsion in 3D space
        for (let i = 0; i < COUNT; i++) {
          const i3 = i * 3;
          const v = velocities[i];

          posAttr.array[i3]     += v.x;
          posAttr.array[i3 + 1] += v.y;
          posAttr.array[i3 + 2] += v.z;

          // soft bounds
          if (Math.abs(posAttr.array[i3]) > 50) v.x *= -1;
          if (Math.abs(posAttr.array[i3 + 1]) > 32) v.y *= -1;
          if (Math.abs(posAttr.array[i3 + 2]) > 25) v.z *= -1;

          // mouse influence projected roughly
          const mx = mouse.x * 25;
          const my = mouse.y * 15;
          const dx = posAttr.array[i3] - mx;
          const dy = posAttr.array[i3 + 1] - my;
          const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
          if (dist < 18) {
            const f = (18 - dist) / 18 * 0.08;
            posAttr.array[i3]     += (dx / dist) * f;
            posAttr.array[i3 + 1] += (dy / dist) * f;
          }
        }
        posAttr.needsUpdate = true;

        // slow rotation of whole system
        points.rotation.y = t * 0.03;
        points.rotation.x = Math.sin(t * 0.1) * 0.05;

        renderer.render(scene, camera);
      }

      animate();
    })();
