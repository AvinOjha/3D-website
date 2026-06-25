/* ==========================================================================
   Amber & Oak Coffee Co. - Core Application Script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State ---
    const state = {
        webglSupported: true,
        loaded: false,
        mouse: { x: 0, y: 0, targetX: 0, targetY: 0 },
        scrollProgress: 0,
        // GSAP-animated camera target parameters (lerped in render loop)
        cameraAnim: {
            x: 0,
            y: 3.5,
            z: 9.0,
            lookAtY: 0.5,
            cupRotationY: 0,
            particlesSpeed: 1.0,
            fogNear: 5,
            fogFar: 15,
            silhouettesOpacity: 1.0,
            godrayIntensity: 0.12
        }
    };

    // --- WebGL Compatibility Check ---
    function checkWebGLSupport() {
        try {
            const canvas = document.createElement('canvas');
            const result = !!(window.WebGLRenderingContext && 
                (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
            state.webglSupported = result;
            return result;
        } catch (e) {
            state.webglSupported = false;
            return false;
        }
    }

    if (!checkWebGLSupport()) {
        document.getElementById('webgl-fallback').classList.remove('hidden');
        document.getElementById('preloader').style.display = 'none';
        return; // Halt loading 3D dependencies
    }

    // --- Initialize Smooth Scroll (Lenis) ---
    const lenis = new Lenis({
        duration: 1.4,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1.0,
        smoothTouch: false,
        touchMultiplier: 2.0,
        infinite: false,
    });

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Sync Lenis with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // --- Awwwards Custom Cursor tracking ---
    const cursorDot = document.getElementById('custom-cursor-dot');
    const cursorRing = document.getElementById('custom-cursor-ring');

    if (window.innerWidth > 768) {
        // Prepare GSAP quick setter for performance
        const xDotTo = gsap.quickTo(cursorDot, "x", { duration: 0.08, ease: "power3.out" });
        const yDotTo = gsap.quickTo(cursorDot, "y", { duration: 0.08, ease: "power3.out" });
        const xRingTo = gsap.quickTo(cursorRing, "x", { duration: 0.22, ease: "power3.out" });
        const yRingTo = gsap.quickTo(cursorRing, "y", { duration: 0.22, ease: "power3.out" });

        window.addEventListener('mousemove', (e) => {
            xDotTo(e.clientX);
            yDotTo(e.clientY);
            xRingTo(e.clientX);
            yRingTo(e.clientY);

            // Save for mouse parallax look
            state.mouse.targetX = (e.clientX / window.innerWidth) - 0.5;
            state.mouse.targetY = (e.clientY / window.innerHeight) - 0.5;
        });

        // Detect all interactive nodes for hover scaling
        const hoverables = document.querySelectorAll('a, button, select, input, .menu-card, [role="button"], .craft-callout');
        hoverables.forEach(node => {
            node.addEventListener('mouseenter', () => {
                cursorDot.classList.add('active');
                cursorRing.classList.add('active');
            });
            node.addEventListener('mouseleave', () => {
                cursorDot.classList.remove('active');
                cursorRing.classList.remove('active');
            });
        });
    } else {
        // Hide on mobile/tablet
        if (cursorDot) cursorDot.style.display = 'none';
        if (cursorRing) cursorRing.style.display = 'none';
    }

    // --- UI Interactions & Mobile Nav Drawer ---
    const header = document.querySelector('.main-header');
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const mainNav = document.querySelector('.main-nav');
    const navLinks = document.querySelectorAll('.nav-link');

    // Header scroll background threshold
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    mobileMenuToggle.addEventListener('click', () => {
        mobileMenuToggle.classList.toggle('open');
        mainNav.classList.toggle('open');
    });

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuToggle.classList.remove('open');
            mainNav.classList.remove('open');
        });
    });

    // Custom Preloader Progress Handler
    const preloader = document.getElementById('preloader');
    const progressFill = document.querySelector('.loader-progress-fill');
    const statusText = document.querySelector('.loader-status');

    const loaderPhrases = [
        "Grinding single-origin beans...",
        "Tamping the espresso puck...",
        "Pre-heating the ceramic...",
        "Brewing golden crema..."
    ];

    let currentProgress = 0;
    const progressInterval = setInterval(() => {
        if (currentProgress < 90) {
            currentProgress += Math.floor(Math.random() * 8) + 2;
            if (currentProgress > 90) currentProgress = 90;
            progressFill.style.width = `${currentProgress}%`;
            
            const phaseIndex = Math.floor((currentProgress / 100) * loaderPhrases.length);
            if (loaderPhrases[phaseIndex]) {
                statusText.textContent = loaderPhrases[phaseIndex];
            }
        }
    }, 150);

    function completePreloading() {
        clearInterval(progressInterval);
        progressFill.style.width = '100%';
        statusText.textContent = "Served warm.";
        
        setTimeout(() => {
            preloader.style.opacity = '0';
            setTimeout(() => {
                preloader.style.display = 'none';
                state.loaded = true;
                
                // Trigger initial GSAP entry reveals
                gsap.to('#hero .text-reveal', {
                    opacity: 1,
                    y: 0,
                    duration: 1.2,
                    stagger: 0.18,
                    ease: "power3.out"
                });
            }, 800);
        }, 550);
    }

    // --- Booking Form Validation & Success ---
    const bookingForm = document.getElementById('booking-form');
    const bookingSuccess = document.getElementById('booking-success');
    const resetBookingBtn = document.getElementById('btn-reset-booking');

    const dateInput = document.getElementById('booking-date');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
    }

    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        let isValid = true;

        const inputs = bookingForm.querySelectorAll('input, select');
        inputs.forEach(input => {
            const group = input.parentElement;
            if (!input.checkValidity()) {
                group.classList.add('invalid');
                isValid = false;
            } else {
                group.classList.remove('invalid');
            }
        });

        if (isValid) {
            document.getElementById('success-user-name').textContent = document.getElementById('booking-name').value;
            document.getElementById('success-user-guests').textContent = document.getElementById('booking-guests').value;
            
            const rawDate = new Date(document.getElementById('booking-date').value);
            const options = { weekday: 'long', month: 'short', day: 'numeric' };
            document.getElementById('success-user-date').textContent = rawDate.toLocaleDateString('en-US', options);
            
            const selectTime = document.getElementById('booking-time');
            document.getElementById('success-user-time').textContent = selectTime.options[selectTime.selectedIndex].text;

            gsap.to(bookingForm, {
                opacity: 0,
                y: -20,
                duration: 0.4,
                onComplete: () => {
                    bookingForm.classList.add('hidden');
                    bookingSuccess.classList.remove('hidden');
                    gsap.fromTo(bookingSuccess, 
                        { opacity: 0, y: 20 },
                        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
                    );
                }
            });
        }
    });

    bookingForm.querySelectorAll('input, select').forEach(input => {
        input.addEventListener('input', () => {
            if (input.checkValidity()) input.parentElement.classList.remove('invalid');
        });
        input.addEventListener('change', () => {
            if (input.checkValidity()) input.parentElement.classList.remove('invalid');
        });
    });

    resetBookingBtn.addEventListener('click', () => {
        bookingForm.reset();
        gsap.to(bookingSuccess, {
            opacity: 0,
            y: 20,
            duration: 0.4,
            onComplete: () => {
                bookingSuccess.classList.add('hidden');
                bookingForm.classList.remove('hidden');
                bookingForm.style.opacity = '1';
                bookingForm.style.transform = 'translateY(0)';
            }
        });
    });

    // --- Magnetic Hover Effects on Buttons ---
    const magneticElements = document.querySelectorAll('.btn-magnetic');
    if (window.innerWidth > 768) {
        magneticElements.forEach(elem => {
            elem.addEventListener('mousemove', (e) => {
                const bound = elem.getBoundingClientRect();
                const x = e.clientX - bound.left - (bound.width / 2);
                const y = e.clientY - bound.top - (bound.height / 2);
                
                gsap.to(elem, {
                    x: x * 0.35,
                    y: y * 0.35,
                    scale: 1.05,
                    duration: 0.3,
                    ease: "power2.out"
                });
            });

            elem.addEventListener('mouseleave', () => {
                gsap.to(elem, {
                    x: 0,
                    y: 0,
                    scale: 1.0,
                    duration: 0.5,
                    ease: "elastic.out(1, 0.4)"
                });
            });
        });
    }

    // --- 3D Menu Card Tilt-on-Hover ---
    const cards = document.querySelectorAll('.menu-card[data-tilt]');
    if (window.innerWidth > 768) {
        cards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                const rotateX = ((rect.height / 2) - y) / 10;
                const rotateY = (x - (rect.width / 2)) / 10;

                gsap.to(card, {
                    rotateX: rotateX,
                    rotateY: rotateY,
                    transformPerspective: 800,
                    ease: "power1.out",
                    duration: 0.2
                });
            });

            card.addEventListener('mouseleave', () => {
                gsap.to(card, {
                    rotateX: 0,
                    rotateY: 0,
                    ease: "power2.out",
                    duration: 0.5
                });
            });
        });
    }

    // --- Three.js 3D Engine Setup ---
    const canvas = document.getElementById('three-canvas');
    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.physicallyCorrectLights = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#170d08', 0.08);

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(state.cameraAnim.x, state.cameraAnim.y, state.cameraAnim.z);

    // --- Procedural Canvas Texture Generators ---
    
    // 1. Latte Art Canvas Texture (with added dusted cocoa specs micro-details)
    function createLatteArtTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // crema base gradient
        const cremaGrad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
        cremaGrad.addColorStop(0, '#532812'); 
        cremaGrad.addColorStop(0.2, '#70391d');
        cremaGrad.addColorStop(0.5, '#ab6f3a'); 
        cremaGrad.addColorStop(0.8, '#b88450'); 
        cremaGrad.addColorStop(1, '#532812');
        ctx.fillStyle = cremaGrad;
        ctx.fillRect(0, 0, 512, 512);

        // Crema textured details/spirals
        ctx.strokeStyle = 'rgba(64, 28, 10, 0.3)';
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(256, 256, 120 + i * 35, 0.5 + i * 0.3, Math.PI * 1.6 - i * 0.2);
            ctx.stroke();
        }

        // Draw barista heart art (cream off-white)
        ctx.fillStyle = '#faf4e5';
        ctx.shadowColor = 'rgba(112, 57, 29, 0.7)';
        ctx.shadowBlur = 15;

        // Big outer heart
        ctx.beginPath();
        ctx.moveTo(256, 350);
        ctx.bezierCurveTo(136, 250, 136, 130, 256, 195);
        ctx.bezierCurveTo(376, 130, 376, 250, 256, 350);
        ctx.fill();

        // Inner nested heart
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(256, 310);
        ctx.bezierCurveTo(166, 220, 166, 140, 256, 190);
        ctx.bezierCurveTo(346, 140, 346, 220, 256, 310);
        ctx.fill();

        // Heart tail drag (stem line)
        ctx.strokeStyle = '#faf4e5';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(256, 120);
        ctx.lineTo(256, 375);
        ctx.stroke();

        // Soft froth edges
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(250, 244, 229, 0.4)';
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            const rx = 256 + Math.cos(angle) * 160;
            const ry = 256 + Math.sin(angle) * 160;
            ctx.beginPath();
            ctx.arc(rx + (Math.random() - 0.5) * 20, ry + (Math.random() - 0.5) * 20, 12 + Math.random() * 10, 0, Math.PI * 2);
            ctx.fill();
        }

        // Micro-detail: cocoa dust specs
        ctx.fillStyle = 'rgba(68, 32, 16, 0.8)';
        for (let i = 0; i < 40; i++) {
            const radius = 60 + Math.random() * 90;
            const angle = Math.random() * Math.PI * 2;
            const dx = 256 + Math.cos(angle) * radius;
            const dy = 256 + Math.sin(angle) * radius;
            ctx.beginPath();
            ctx.arc(dx, dy, 1 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        return tex;
    }

    // 2. Wood Table Diffuse & Bump Textures
    function createWoodTextures() {
        const dCanvas = document.createElement('canvas');
        dCanvas.width = 1024;
        dCanvas.height = 1024;
        const dCtx = dCanvas.getContext('2d');

        const bCanvas = document.createElement('canvas');
        bCanvas.width = 1024;
        bCanvas.height = 1024;
        const bCtx = bCanvas.getContext('2d');

        // Table Diffuse Base - Rich Mahogany Amber
        const woodGrad = dCtx.createLinearGradient(0, 0, 1024, 1024);
        woodGrad.addColorStop(0, '#23120a');
        woodGrad.addColorStop(0.5, '#351b0f');
        woodGrad.addColorStop(1, '#1e0c05');
        dCtx.fillStyle = woodGrad;
        dCtx.fillRect(0, 0, 1024, 1024);

        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, 1024, 1024);

        // Draw Wood Grain Fibers
        for (let i = 0; i < 200; i++) {
            const startX = -200 + Math.random() * 1424;
            const width = 1 + Math.random() * 3;
            
            const colorRnd = Math.random();
            let color = 'rgba(74, 38, 20, 0.4)';
            if (colorRnd > 0.7) color = 'rgba(112, 65, 38, 0.25)'; 
            if (colorRnd < 0.2) color = 'rgba(21, 9, 4, 0.5)';    
            dCtx.strokeStyle = color;
            dCtx.lineWidth = width;

            bCtx.strokeStyle = colorRnd > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.12)';
            bCtx.lineWidth = width;

            dCtx.beginPath();
            bCtx.beginPath();

            dCtx.moveTo(startX, -50);
            bCtx.moveTo(startX, -50);

            let currX = startX;
            for (let y = 0; y <= 1024; y += 40) {
                currX += Math.sin(y * 0.003 + i) * 2.5 + (Math.random() - 0.5) * 1.5;
                dCtx.lineTo(currX, y);
                bCtx.lineTo(currX, y);
            }
            dCtx.stroke();
            bCtx.stroke();
        }

        // Draw Wood Knots
        for (let k = 0; k < 4; k++) {
            const kx = 100 + Math.random() * 824;
            const ky = 100 + Math.random() * 824;
            const radX = 30 + Math.random() * 30;
            const radY = 15 + Math.random() * 15;
            const rot = Math.random() * Math.PI;

            dCtx.fillStyle = 'rgba(21, 9, 4, 0.6)';
            dCtx.beginPath();
            dCtx.ellipse(kx, ky, radX, radY, rot, 0, Math.PI * 2);
            dCtx.fill();

            dCtx.strokeStyle = 'rgba(74, 38, 20, 0.5)';
            dCtx.lineWidth = 2;
            for (let r = 1; r < 5; r++) {
                dCtx.beginPath();
                dCtx.ellipse(kx, ky, radX + r * 10, radY + r * 6, rot, 0, Math.PI * 2);
                dCtx.stroke();
            }

            bCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            bCtx.beginPath();
            bCtx.ellipse(kx, ky, radX, radY, rot, 0, Math.PI * 2);
            bCtx.fill();
        }

        return {
            diffuse: new THREE.CanvasTexture(dCanvas),
            bump: new THREE.CanvasTexture(bCanvas)
        };
    }

    // 3. Cafe Foreground Silhouettes Canvas Texture
    function createSilhouetteTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 1024, 1024);

        ctx.fillStyle = '#0f0502';

        // Window Frame Pane Left
        ctx.fillRect(0, 0, 110, 1024); 
        ctx.fillRect(0, 350, 450, 20); 
        ctx.fillRect(0, 750, 450, 20); 

        // Counter Silhouette Bottom
        ctx.beginPath();
        ctx.moveTo(0, 850);
        ctx.lineTo(1024, 890); 
        ctx.lineTo(1024, 1024);
        ctx.lineTo(0, 1024);
        ctx.closePath();
        ctx.fill();

        // Pendant Lamp Left
        ctx.fillRect(250, 0, 2, 280); 
        ctx.beginPath();
        ctx.arc(251, 290, 24, Math.PI, 0); 
        ctx.fill();

        // Pendant Lamp Right
        ctx.fillRect(720, 0, 2, 190); 
        ctx.beginPath();
        ctx.arc(721, 200, 18, Math.PI, 0); 
        ctx.fill();

        // Coffee Jars/Tins on shelves (Bottom Right)
        ctx.fillRect(650, 750, 374, 12); 
        ctx.fillRect(700, 640, 50, 110); 
        ctx.fillRect(770, 660, 45, 90);  
        ctx.fillRect(835, 620, 55, 130); 

        return new THREE.CanvasTexture(canvas);
    }

    // 4. Volumetric Steam Sprite Particle Canvas Texture
    function createSteamParticleTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 128, 128);

        const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
        grad.addColorStop(0, 'rgba(255, 235, 210, 0.22)'); 
        grad.addColorStop(0.3, 'rgba(255, 235, 210, 0.08)');
        grad.addColorStop(1, 'rgba(255, 235, 210, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);

        return new THREE.CanvasTexture(canvas);
    }

    // 5. Coffee Bean Procedural Texture
    function createCoffeeBeanTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');

        // Dark bean base color
        ctx.fillStyle = '#382015';
        ctx.fillRect(0, 0, 128, 128);

        // Center groove line (dark indent)
        ctx.strokeStyle = '#1e0c05';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(64, 0);
        ctx.quadraticCurveTo(74, 64, 64, 128);
        ctx.stroke();

        // Organic light highlights on the edges
        ctx.strokeStyle = 'rgba(181, 122, 52, 0.18)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(25, 20);
        ctx.quadraticCurveTo(15, 64, 25, 108);
        ctx.stroke();

        return new THREE.CanvasTexture(canvas);
    }

    // --- 3D Scene Assembly ---

    const latteArtTex = createLatteArtTexture();
    const woodTextures = createWoodTextures();
    const silTex = createSilhouetteTexture();
    const steamTex = createSteamParticleTexture();
    const beanTex = createCoffeeBeanTexture();

    // Group for entire centerpiece (cup, saucer, spoon, liquid, beans)
    const centerpieceGroup = new THREE.Group();
    scene.add(centerpieceGroup);

    // Premium Glossy Ceramic PBR Material
    const ceramicMaterial = new THREE.MeshPhysicalMaterial({
        color: '#faf7f2',
        roughness: 0.14,
        metalness: 0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 0.95,
        envMapIntensity: 0.95
    });

    // 1. Saucer Geometry
    const saucerPoints = [];
    saucerPoints.push(new THREE.Vector2(0, 0));
    saucerPoints.push(new THREE.Vector2(0.4, 0.01));
    saucerPoints.push(new THREE.Vector2(1.2, 0.02));
    saucerPoints.push(new THREE.Vector2(2.1, 0.18));
    saucerPoints.push(new THREE.Vector2(2.2, 0.22)); 
    saucerPoints.push(new THREE.Vector2(2.16, 0.2));  
    saucerPoints.push(new THREE.Vector2(1.3, 0.08));
    saucerPoints.push(new THREE.Vector2(0.8, 0.04));
    saucerPoints.push(new THREE.Vector2(0, 0.04));

    const saucerGeom = new THREE.LatheGeometry(saucerPoints, 64);
    const saucerMesh = new THREE.Mesh(saucerGeom, ceramicMaterial);
    saucerMesh.castShadow = true;
    saucerMesh.receiveShadow = true;
    centerpieceGroup.add(saucerMesh);

    // 2. Coffee Cup Geometry
    const cupPoints = [];
    cupPoints.push(new THREE.Vector2(0, 0));
    cupPoints.push(new THREE.Vector2(0.6, 0));      
    cupPoints.push(new THREE.Vector2(0.85, 0.8));   
    cupPoints.push(new THREE.Vector2(0.95, 1.3));   
    cupPoints.push(new THREE.Vector2(0.92, 1.32));  
    cupPoints.push(new THREE.Vector2(0.88, 1.28));  
    cupPoints.push(new THREE.Vector2(0.82, 0.8));   
    cupPoints.push(new THREE.Vector2(0.55, 0.15));  
    cupPoints.push(new THREE.Vector2(0, 0.15));

    const cupGeom = new THREE.LatheGeometry(cupPoints, 64);
    const cupMesh = new THREE.Mesh(cupGeom, ceramicMaterial);
    cupMesh.position.y = 0.04; 
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    centerpieceGroup.add(cupMesh);

    // 3. Cup Handle
    const handleGeom = new THREE.TorusGeometry(0.32, 0.075, 16, 64, Math.PI * 1.25);
    const handleMesh = new THREE.Mesh(handleGeom, ceramicMaterial);
    handleMesh.position.set(-0.84, 0.72, 0);
    handleMesh.rotation.z = Math.PI * 0.9;
    handleMesh.scale.set(1, 1.2, 1);
    handleMesh.castShadow = true;
    centerpieceGroup.add(handleMesh);

    // 4. Coffee Liquid surface using custom ripple vertex shader
    const liquidGeom = new THREE.CylinderGeometry(0.86, 0.85, 0.05, 64, 4); // higher segments for wave displacement
    
    const liquidShaderMaterial = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uMap: { value: latteArtTex }
        },
        vertexShader: `
            varying vec2 vUv;
            uniform float uTime;
            void main() {
                vUv = uv;
                vec3 pos = position;
                // Calculate distance from center (X-Z plane radial length)
                float dist = length(pos.xz);
                // Apply a very gentle radial ripple wave displacement on Y axis
                if (dist > 0.05) {
                    pos.y += sin(dist * 14.0 - uTime * 2.8) * 0.011 * (1.0 - dist);
                }
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
        `,
        fragmentShader: `
            varying vec2 vUv;
            uniform sampler2D uMap;
            void main() {
                gl_FragColor = texture2D(uMap, vUv);
            }
        `
    });

    const liquidMesh = new THREE.Mesh(liquidGeom, liquidShaderMaterial);
    liquidMesh.position.set(0, 1.23, 0); 
    liquidMesh.receiveShadow = true;
    centerpieceGroup.add(liquidMesh);

    // 5. Vintage Brass Spoon (Highly specular gold highlight)
    const spoonGroup = new THREE.Group();
    const spoonMaterial = new THREE.MeshPhysicalMaterial({
        color: '#bfa17c', 
        roughness: 0.18, // polished brass look
        metalness: 0.96,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1
    });

    const spoonBowlGeom = new THREE.SphereGeometry(0.14, 32, 16);
    const spoonBowl = new THREE.Mesh(spoonBowlGeom, spoonMaterial);
    spoonBowl.scale.set(2.0, 0.4, 1.15); 
    spoonBowl.position.x = 0.25;
    spoonGroup.add(spoonBowl);

    const spoonHandleGeom = new THREE.BoxGeometry(0.85, 0.015, 0.04);
    const spoonHandle = new THREE.Mesh(spoonHandleGeom, spoonMaterial);
    spoonHandle.position.set(-0.25, 0.04, 0);
    spoonHandle.rotation.z = -0.05;
    spoonGroup.add(spoonHandle);

    spoonGroup.position.set(1.15, 0.06, 0.6);
    spoonGroup.rotation.set(-0.15, -Math.PI / 4, 0.1);
    spoonGroup.castShadow = true;
    centerpieceGroup.add(spoonGroup);

    // 6. Scattered Coffee Beans (Micro-details near saucer base)
    const beansGroup = new THREE.Group();
    centerpieceGroup.add(beansGroup);

    const beanGeom = new THREE.SphereGeometry(0.13, 16, 16);
    beanGeom.scale(1.2, 0.72, 0.8); // squash into coffee bean shape

    const beanMaterial = new THREE.MeshStandardMaterial({
        map: beanTex,
        roughness: 0.65,
        metalness: 0.05
    });

    const scatteredBeans = [
        { pos: [1.35, 0.02, 0.1], rot: [0.5, 1.3, 0.8] },
        { pos: [-1.4, 0.02, 0.5], rot: [0.2, 0.4, 1.3] },
        { pos: [1.5, 0.02, -0.4], rot: [0.9, -0.5, 0.1] },
        { pos: [0.9, 0.02, -1.3], rot: [-0.3, 0.8, -1.0] },
        { pos: [-0.7, 0.02, 1.2], rot: [1.2, -1.0, 0.4] }
    ];

    scatteredBeans.forEach(data => {
        const beanMesh = new THREE.Mesh(beanGeom, beanMaterial);
        beanMesh.position.set(data.pos[0], data.pos[1], data.pos[2]);
        beanMesh.rotation.set(data.rot[0], data.rot[1], data.rot[2]);
        beanMesh.castShadow = true;
        beanMesh.receiveShadow = true;
        beansGroup.add(beanMesh);
    });

    centerpieceGroup.position.set(0, -0.4, 0);

    // 7. Warm Oak Table-top
    const tableGeom = new THREE.PlaneGeometry(40, 40);
    const tableMaterial = new THREE.MeshPhysicalMaterial({
        map: woodTextures.diffuse,
        bumpMap: woodTextures.bump,
        bumpScale: 0.035,
        roughness: 0.58,
        metalness: 0.04,
        clearcoat: 0.2,
        clearcoatRoughness: 0.4
    });
    const tableMesh = new THREE.Mesh(tableGeom, tableMaterial);
    tableMesh.rotation.x = -Math.PI / 2;
    tableMesh.position.y = -0.4;
    tableMesh.receiveShadow = true;
    scene.add(tableMesh);

    // 8. Depth Layered Silhouettes
    const silGeom = new THREE.PlaneGeometry(16, 16);
    const silMaterial = new THREE.MeshBasicMaterial({
        map: silTex,
        transparent: true,
        opacity: state.cameraAnim.silhouettesOpacity,
        depthWrite: false, 
    });
    const silMesh = new THREE.Mesh(silGeom, silMaterial);
    silMesh.position.set(0, 2.5, 6.2);
    scene.add(silMesh);

    // 9. Volumetric God-ray Beam (Tilted transparent cylinder with additive blending)
    const rayGeom = new THREE.CylinderGeometry(0.8, 2.0, 10, 32, 1, true); // open caps
    
    // Create soft gradient texture for god-ray transparency falloff
    const rayCanvas = document.createElement('canvas');
    rayCanvas.width = 128;
    rayCanvas.height = 256;
    const rCtx = rayCanvas.getContext('2d');
    const rGrad = rCtx.createLinearGradient(0, 0, 0, 256);
    rGrad.addColorStop(0, 'rgba(255, 210, 140, 0)');      // transparent top
    rGrad.addColorStop(0.3, 'rgba(255, 210, 140, 0.35)');  // core light
    rGrad.addColorStop(0.7, 'rgba(255, 210, 140, 0.15)');
    rGrad.addColorStop(1, 'rgba(255, 210, 140, 0)');      // transparent base
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(0, 0, 128, 256);
    const rayTex = new THREE.CanvasTexture(rayCanvas);

    const rayMaterial = new THREE.MeshBasicMaterial({
        map: rayTex,
        transparent: true,
        opacity: state.cameraAnim.godrayIntensity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });

    const godrayMesh = new THREE.Mesh(rayGeom, rayMaterial);
    godrayMesh.position.set(-1.8, 2.0, -1.8);
    godrayMesh.rotation.z = Math.PI * 0.22; // diagonal lean
    godrayMesh.rotation.x = Math.PI * 0.12; 
    scene.add(godrayMesh);

    // --- Atmospheric Effects & Particles ---

    // 1. Floating Golden Dust Motes (Floating inside the godray path)
    const isMobile = window.innerWidth <= 768;
    const dustCount = isMobile ? 30 : 130;
    const dustGeom = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustSpeeds = [];

    for (let i = 0; i < dustCount; i++) {
        // Spawn dust motes slanted across the screen, mimicking the light beam
        dustPos[i * 3] = -4 + Math.random() * 8;      // x
        dustPos[i * 3 + 1] = -0.4 + Math.random() * 4.5;   // y
        dustPos[i * 3 + 2] = -4 + Math.random() * 8;     // z
        
        dustSpeeds.push({
            y: 0.0015 + Math.random() * 0.002,
            x: 0.0008 + Math.random() * 0.0012, // drift slightly down/right
            sway: 0.001 + Math.random() * 0.002,
            swayPhase: Math.random() * Math.PI * 2
        });
    }

    dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

    const dCanvas = document.createElement('canvas');
    dCanvas.width = 16;
    dCanvas.height = 16;
    const dCtx = dCanvas.getContext('2d');
    const dGrad = dCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
    dGrad.addColorStop(0, 'rgba(255, 215, 130, 0.95)'); 
    dGrad.addColorStop(0.4, 'rgba(255, 215, 130, 0.35)');
    dGrad.addColorStop(1, 'rgba(255, 215, 130, 0)');
    dCtx.fillStyle = dGrad;
    dCtx.fillRect(0, 0, 16, 16);
    const dustTex = new THREE.CanvasTexture(dCanvas);

    const dustMaterial = new THREE.PointsMaterial({
        size: isMobile ? 0.13 : 0.075,
        map: dustTex,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const dustPoints = new THREE.Points(dustGeom, dustMaterial);
    scene.add(dustPoints);

    // 2. Rising Coffee Steam Particles
    const steamGroup = new THREE.Group();
    scene.add(steamGroup);

    const steamCount = isMobile ? 7 : 24;
    const steamParticles = [];
    
    const steamMat = new THREE.SpriteMaterial({
        map: steamTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    for (let i = 0; i < steamCount; i++) {
        const sprite = new THREE.Sprite(steamMat.clone());
        sprite.scale.set(0.18, 0.18, 1);
        resetSteamParticle(sprite, true); 
        steamGroup.add(sprite);
        steamParticles.push(sprite);
    }

    function resetSteamParticle(sprite, randomY = false) {
        sprite.position.x = (Math.random() - 0.5) * 0.2;
        sprite.position.y = 0.85 + (randomY ? Math.random() * 1.5 : 0);
        sprite.position.z = (Math.random() - 0.5) * 0.2;
        
        sprite.material.opacity = 0;
        
        const scale = 0.14 + Math.random() * 0.14;
        sprite.scale.set(scale, scale, 1);
        
        sprite.userData = {
            speedY: 0.005 + Math.random() * 0.006,
            speedX: 0.0005 + (Math.random() - 0.5) * 0.003, // subtle breeze drift
            swayFreq: 1.2 + Math.random() * 1.8,
            swayPhase: Math.random() * Math.PI * 2,
            maxHeight: 2.7 + Math.random() * 0.7,
            life: 0,
            growth: 0.003 + Math.random() * 0.004
        };
    }

    function updateSteam() {
        steamParticles.forEach(sprite => {
            const data = sprite.userData;
            data.life += 0.01;
            
            // Rise up + slow wind breeze offset
            sprite.position.y += data.speedY * state.cameraAnim.particlesSpeed;
            sprite.position.x += data.speedX * state.cameraAnim.particlesSpeed;
            // Sway horizontally
            sprite.position.x += (Math.sin(sprite.position.y * data.swayFreq + data.swayPhase) * 0.0022) * state.cameraAnim.particlesSpeed;
            
            sprite.scale.x += data.growth * state.cameraAnim.particlesSpeed;
            sprite.scale.y += data.growth * state.cameraAnim.particlesSpeed;

            const heightFrac = (sprite.position.y - 0.85) / (data.maxHeight - 0.85);
            if (heightFrac < 0.25) {
                sprite.material.opacity = (heightFrac / 0.25) * 0.58; 
            } else {
                sprite.material.opacity = Math.max(0, 0.58 * (1 - (heightFrac - 0.25) / 0.75)); 
            }

            if (sprite.position.y > data.maxHeight || sprite.material.opacity <= 0) {
                resetSteamParticle(sprite);
            }
        });
    }

    // --- Lighting Setup ---
    
    const ambientLight = new THREE.AmbientLight('#2a150b', 1.7);
    scene.add(ambientLight);

    // Warm Morning Sun Key Light
    const keyLight = new THREE.DirectionalLight('#ffab55', 4.8);
    keyLight.position.set(6, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    // Warm Rim Light
    const rimLight = new THREE.DirectionalLight('#fcd9a4', 3.2);
    rimLight.position.set(-6, 3, -4);
    scene.add(rimLight);

    // Point Light near left virtual pendant lamp
    const lampGlow = new THREE.PointLight('#ffd085', 2.2, 8);
    lampGlow.position.set(-2.5, 3, 3);
    scene.add(lampGlow);

    // Point Light near right virtual pendant lamp
    const lampGlowRight = new THREE.PointLight('#ffd085', 1.6, 8);
    lampGlowRight.position.set(4.5, 2.5, 2);
    scene.add(lampGlowRight);

    // Direct lighting bounce specifically for Spoon Specular Highlights
    const spoonHighlightLight = new THREE.DirectionalLight('#ffffff', 1.2);
    spoonHighlightLight.position.set(2, 2, 2);
    scene.add(spoonHighlightLight);

    // Complete loader screen triggers
    completePreloading();

    // --- Dynamic SVG Underlines Drawing on enter ---
    const paths = document.querySelectorAll('.heading-line path');
    paths.forEach(path => {
        gsap.fromTo(path, 
            { strokeDashoffset: 300 },
            {
                strokeDashoffset: 0,
                duration: 1.5,
                ease: "power2.out",
                scrollTrigger: {
                    trigger: path.parentElement,
                    start: "top 85%",
                    toggleActions: "play none none none"
                }
            }
        );
    });

    // --- Stats Counter counting up with soft easing ---
    const stats = document.querySelectorAll('.stat-number');
    stats.forEach(stat => {
        const targetVal = parseInt(stat.getAttribute('data-target'));
        gsap.fromTo(stat, 
            { innerText: 0 },
            {
                innerText: targetVal,
                duration: 2.2,
                ease: "power2.out",
                snap: { innerText: 1 },
                scrollTrigger: {
                    trigger: stat.parentElement,
                    start: "top 88%",
                    toggleActions: "play none none none"
                }
            }
        );
    });

    // --- The Craft Section Callout toggles ---
    const callouts = document.querySelectorAll('.craft-callout');
    callouts.forEach(callout => {
        ScrollTrigger.create({
            trigger: callout,
            start: "top 65%",
            end: "bottom 35%",
            onEnter: () => activateCallout(callout),
            onEnterBack: () => activateCallout(callout)
        });
    });

    function activateCallout(activeElem) {
        callouts.forEach(elem => elem.classList.remove('active'));
        activeElem.classList.add('active');
    }

    // --- Detailed GSAP Scroll-driven Camera dolly Timeline ---
    gsap.registerPlugin(ScrollTrigger);

    const masterTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: '#scroll-content',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.4,
            onUpdate: (self) => {
                state.scrollProgress = self.progress;

                // Sync the scroll progress coffee cup fill metaphor
                const cremaStop = document.getElementById('crema-stop');
                if (cremaStop) {
                    cremaStop.setAttribute('offset', `${self.progress * 100}%`);
                }
                const progressFillBar = document.querySelector('.scroll-progress-fill-bar');
                if (progressFillBar) {
                    progressFillBar.style.height = `${self.progress * 100}%`;
                }
            }
        }
    });

    masterTimeline
        // Stage 1: Dolly in to cafe entrance (Hero -> Story)
        .to(state.cameraAnim, {
            x: 0,
            y: 1.9,
            z: 5.2,
            lookAtY: 0.5,
            silhouettesOpacity: 0.0,
            duration: 1.5,
            ease: "power2.inOut"
        }, 0)
        .to('#story .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8
        }, 0.6)

        // Stage 2: Camera pans/arcs around cup during 'The Craft' callouts (Story -> Craft)
        .to(state.cameraAnim, {
            x: -0.45,
            y: 1.62,
            z: 3.8,
            lookAtY: 0.45,
            cupRotationY: Math.PI * 0.12,
            duration: 1.2,
            ease: "power2.inOut"
        }, 1.5)
        .to('#craft .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.12,
            duration: 0.8
        }, 1.9)
        // Sub-pan rotation highlights for method callouts
        .to(state.cameraAnim, {
            cupRotationY: Math.PI * 0.4,
            x: -0.55,
            y: 1.5,
            z: 3.5,
            duration: 1.0,
            ease: "power2.inOut"
        }, 2.5)
        .to(state.cameraAnim, {
            cupRotationY: Math.PI * 0.72,
            x: -0.38,
            y: 1.68,
            z: 3.4,
            lookAtY: 0.35,
            duration: 1.0,
            ease: "power2.inOut"
        }, 3.5)

        // Stage 3: Cup centers on left viewport flank (Craft -> Menu)
        .to(state.cameraAnim, {
            x: -1.15,
            y: 1.45,
            z: 3.25,
            lookAtY: 0.4,
            cupRotationY: Math.PI * 0.9,
            duration: 1.5,
            ease: "power2.inOut"
        }, 4.5)
        .to('#menu .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8
        }, 5.0)

        // Stage 4: Cup pans across to right viewport flank (Menu -> Visit)
        .to(state.cameraAnim, {
            x: 1.15,
            y: 1.45,
            z: 3.25,
            lookAtY: 0.4,
            cupRotationY: Math.PI * 1.25,
            duration: 1.5,
            ease: "power2.inOut"
        }, 6.0)
        .to('#visit .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8
        }, 6.5)

        // Stage 5: Cup pans left and tilts down at saucer level (Visit -> Reserve)
        .to(state.cameraAnim, {
            x: -1.15,
            y: 1.35,
            z: 3.1,
            lookAtY: 0.35,
            cupRotationY: Math.PI * 1.6,
            duration: 1.5,
            ease: "power2.inOut"
        }, 7.5)
        .to('#reserve .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8
        }, 8.0)

        // Stage 6: Final centered camera dolly (Reserve -> Order Online / Footer)
        .to(state.cameraAnim, {
            x: 0,
            y: 1.95,
            z: 4.15,
            lookAtY: 0.42,
            cupRotationY: Math.PI * 2.0,
            particlesSpeed: 1.35, 
            godrayIntensity: 0.05, // focus concentrates back on the cup, rays dim
            duration: 1.5,
            ease: "power2.inOut"
        }, 9.0)
        .to('#order .text-reveal', {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.8
        }, 9.5);

    // Stagger fade gallery elements on scroll
    gsap.fromTo('#gallery .text-reveal', 
        { opacity: 0, y: 40 },
        {
            opacity: 1, 
            y: 0, 
            stagger: 0.12, 
            duration: 0.8,
            scrollTrigger: {
                trigger: '#gallery',
                start: 'top 75%',
                toggleActions: 'play none none none'
            }
        }
    );

    // Gallery horizontal parallax scroll adjustments (simulates depth offsets)
    const galleryItems = document.querySelectorAll('.gallery-item');
    galleryItems.forEach(item => {
        const speed = parseFloat(item.getAttribute('data-speed')) || 1.0;
        gsap.to(item, {
            y: -35 * speed,
            ease: "none",
            scrollTrigger: {
                trigger: '#gallery',
                start: "top bottom",
                end: "bottom top",
                scrub: true
            }
        });
    });

    // --- Renderer Resize Handler ---
    window.addEventListener('resize', () => {
        const width = window.innerWidth;
        const height = window.innerHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const isMobileNow = width <= 768;
        dustMaterial.size = isMobileNow ? 0.13 : 0.075;
    });

    // --- Animation Rendering Loop ---
    const clock = new THREE.Clock();
    let lastElapsedTime = 0;

    function animate() {
        requestAnimationFrame(animate);

        const elapsedTime = clock.getElapsedTime();
        const deltaTime = elapsedTime - lastElapsedTime;
        lastElapsedTime = elapsedTime;

        // Update Shader Material uniform for liquid ripple waves
        liquidShaderMaterial.uniforms.uTime.value = elapsedTime;

        // 1. Slow, organic camera idle sway
        const idleX = Math.sin(elapsedTime * 0.45) * 0.12;
        const idleY = Math.cos(elapsedTime * 0.55) * 0.08;

        // 2. Mouse Parallax interpolation (lerp mouse movements for weight/inertia)
        state.mouse.x += (state.mouse.targetX - state.mouse.x) * 0.035;
        state.mouse.y += (state.mouse.targetY - state.mouse.y) * 0.035;

        const parallaxX = state.mouse.x * 0.72;
        const parallaxY = -state.mouse.y * 0.5;

        // 3. Combine camera animations (GSAP scroll offsets + Idle sway + Mouse parallax)
        const finalCamX = state.cameraAnim.x + idleX + parallaxX;
        const finalCamY = state.cameraAnim.y + idleY + parallaxY;
        const finalCamZ = state.cameraAnim.z; 

        camera.position.set(finalCamX, finalCamY, finalCamZ);

        // Update target lookAt coordinates
        const lookTarget = new THREE.Vector3(
            state.cameraAnim.x * 0.5, 
            state.cameraAnim.lookAtY,
            0
        );
        camera.lookAt(lookTarget);

        // 4. Centerpiece Rotation
        centerpieceGroup.rotation.y = state.cameraAnim.cupRotationY;

        // 5. Update depth silhouettes opacity
        silMaterial.opacity = state.cameraAnim.silhouettesOpacity;

        // 6. Update Volumetric godray intensity
        rayMaterial.opacity = state.cameraAnim.godrayIntensity;

        // 7. Slowly rotate/wobble godray beam to simulate shifting light vectors
        godrayMesh.rotation.y = elapsedTime * 0.015;

        // 8. Update floating dust particles
        const positions = dustPoints.geometry.attributes.position.array;
        for (let i = 0; i < dustCount; i++) {
            const index = i * 3;
            const speed = dustSpeeds[i];
            
            // Move down/right diagonally along god-ray axis
            positions[index + 1] -= speed.y;
            positions[index] += speed.x;
            
            // Sway horizontally
            speed.swayPhase += deltaTime * speed.sway;
            positions[index] += Math.sin(speed.swayPhase) * 0.0012;
            
            // Recycle if particle drifts out of boundary bounds
            if (positions[index + 1] < -0.4) {
                positions[index + 1] = 4.2; 
                positions[index] = -4 + Math.random() * 8;
                positions[index + 2] = -4 + Math.random() * 8;
            }
        }
        dustPoints.geometry.attributes.position.needsUpdate = true;

        // 9. Update steam particles
        updateSteam();

        renderer.render(scene, camera);
    }

    animate();
});
