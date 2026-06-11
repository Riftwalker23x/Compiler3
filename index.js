const canvas = document.getElementById("cosmosCanvas");
const ctx = canvas.getContext("2d", { alpha: true });
const root = document.documentElement;
const body = document.body;
const navHeader = document.getElementById("navHeader");
const progressBar = document.getElementById("scrollProgress");
const motionToggle = document.getElementById("motionToggle");
const hamburger = document.getElementById("hamburger");
const navMenu = document.getElementById("navMenu");
const sectorKicker = document.getElementById("sectorKicker");
const sectorName = document.getElementById("sectorName");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const sectors = [
    {
        name: "Compiler Core",
        kicker: "Sector 01",
        camera: { x: -2050, y: -880 },
        zoom: 0.19,
        rotation: -0.14,
        hueA: 190,
        hueB: 278,
        glow: "rgba(105, 210, 255, 0.26)",
        planet: { x: -1700, y: -730, r: 150, c1: "#7fffd6", c2: "#2447ff", ring: true, label: "NUCES" }
    },
    {
        name: "Idea Nebula",
        kicker: "Sector 02",
        camera: { x: -820, y: 520 },
        zoom: 0.26,
        rotation: 0.22,
        hueA: 307,
        hueB: 43,
        glow: "rgba(255, 107, 214, 0.25)",
        wormhole: true
    },
    {
        name: "Founder Cluster",
        kicker: "Sector 03",
        camera: { x: 460, y: -260 },
        zoom: 0.32,
        rotation: -0.34,
        hueA: 42,
        hueB: 188,
        glow: "rgba(255, 211, 107, 0.22)",
        planet: { x: 690, y: -120, r: 125, c1: "#ffd36b", c2: "#ff6bd6", ring: false, label: "Founders" }
    },
    {
        name: "Member Constellation",
        kicker: "Sector 04",
        camera: { x: 1560, y: 840 },
        zoom: 0.27,
        rotation: 0.48,
        hueA: 156,
        hueB: 217,
        glow: "rgba(127, 255, 214, 0.22)",
        constellation: true
    },
    {
        name: "Project Planet",
        kicker: "Sector 05",
        camera: { x: 2700, y: -380 },
        zoom: 0.34,
        rotation: -0.2,
        hueA: 116,
        hueB: 191,
        glow: "rgba(105, 255, 160, 0.23)",
        planet: { x: 2940, y: -260, r: 175, c1: "#66ff8c", c2: "#2b7a3f", ring: true, label: "Compiler Craft" }
    },
    {
        name: "Launch Gate",
        kicker: "Sector 06",
        camera: { x: 3660, y: 760 },
        zoom: 0.3,
        rotation: 0.16,
        hueA: 190,
        hueB: 33,
        glow: "rgba(105, 210, 255, 0.26)",
        gate: true
    }
];

let width = 0;
let height = 0;
let pixelRatio = 1;
let stars = [];
let dust = [];
let rafId = null;
let paused = reduceMotion.matches;
let pointer = { x: 0, y: 0, active: false };
let scrollProgress = 0;
let smoothProgress = 0;
let scrollVelocity = 0;
let lastScrollY = window.scrollY;
let lastScrollTime = performance.now();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const mixHue = (a, b, t) => {
    let diff = b - a;
    if (Math.abs(diff) > 180) diff -= Math.sign(diff) * 360;
    return (a + diff * t + 360) % 360;
};

function resizeCanvas() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    createGalaxy();
}

function createGalaxy() {
    const starTotal = Math.min(1750, Math.max(760, Math.floor((width * height) / 720)));
    const dustTotal = Math.min(520, Math.max(180, Math.floor(starTotal * 0.32)));

    stars = Array.from({ length: starTotal }, (_, index) => {
        const arm = index % 5;
        const radius = Math.pow(Math.random(), 0.74) * 4450 + 110;
        const spin = radius * 0.0017;
        const angle = arm * ((Math.PI * 2) / 5) + spin + (Math.random() - 0.5) * 0.92;
        const spread = (Math.random() - 0.5) * 380;
        const x = Math.cos(angle) * radius + Math.cos(angle + Math.PI / 2) * spread;
        const y = Math.sin(angle) * radius * 0.54 + Math.sin(angle + Math.PI / 2) * spread * 0.38;

        return {
            x,
            y,
            z: Math.random() * 0.9 + 0.22,
            size: Math.random() * 1.75 + 0.22,
            hueShift: Math.random() * 54 - 27,
            twinkle: Math.random() * Math.PI * 2,
            arm
        };
    });

    dust = Array.from({ length: dustTotal }, () => ({
        x: (Math.random() - 0.5) * 9200,
        y: (Math.random() - 0.5) * 5200,
        z: Math.random() * 0.65 + 0.16,
        r: Math.random() * 105 + 26,
        alpha: Math.random() * 0.05 + 0.025
    }));
}

function getScene(progress = smoothProgress) {
    const scaled = progress * (sectors.length - 1);
    const index = clamp(Math.floor(scaled), 0, sectors.length - 1);
    const nextIndex = clamp(index + 1, 0, sectors.length - 1);
    const t = clamp(scaled - index, 0, 1);
    const a = sectors[index];
    const b = sectors[nextIndex];

    return {
        index,
        nextIndex,
        t,
        name: t > 0.55 ? b.name : a.name,
        kicker: t > 0.55 ? b.kicker : a.kicker,
        camera: {
            x: lerp(a.camera.x, b.camera.x, t),
            y: lerp(a.camera.y, b.camera.y, t)
        },
        zoom: lerp(a.zoom, b.zoom, t),
        rotation: lerp(a.rotation, b.rotation, t),
        hueA: mixHue(a.hueA, b.hueA, t),
        hueB: mixHue(a.hueB, b.hueB, t),
        glow: t > 0.5 ? b.glow : a.glow,
        current: a,
        next: b
    };
}

function worldToScreen(x, y, scene, z = 1) {
    const cos = Math.cos(scene.rotation);
    const sin = Math.sin(scene.rotation);
    const dx = x - scene.camera.x;
    const dy = y - scene.camera.y;
    const rotatedX = dx * cos - dy * sin;
    const rotatedY = dx * sin + dy * cos;
    const depth = 0.42 + z * 0.78;
    const pointerX = pointer.active ? (pointer.x - width / 2) * 0.018 * z : 0;
    const pointerY = pointer.active ? (pointer.y - height / 2) * 0.018 * z : 0;

    return {
        x: width / 2 + rotatedX * scene.zoom * depth + pointerX,
        y: height / 2 + rotatedY * scene.zoom * depth + pointerY,
        scale: scene.zoom * depth
    };
}

function drawBackdrop(time, scene) {
    const driftX = Math.sin(time * 0.00009 + smoothProgress * 4) * 120;
    const driftY = Math.cos(time * 0.00008 + smoothProgress * 3) * 84;

    const base = ctx.createLinearGradient(0, 0, width, height);
    base.addColorStop(0, `hsl(${scene.hueA} 72% 5%)`);
    base.addColorStop(0.48, "#02030a");
    base.addColorStop(1, `hsl(${scene.hueB} 76% 7%)`);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.5 + driftX, height * 0.48 + driftY, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
    glow.addColorStop(0, scene.glow);
    glow.addColorStop(0.34, `hsla(${scene.hueB}, 92%, 64%, 0.09)`);
    glow.addColorStop(0.66, `hsla(${scene.hueA}, 92%, 64%, 0.045)`);
    glow.addColorStop(1, "rgba(2, 3, 10, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
}

function drawDust(scene) {
    for (const cloud of dust) {
        const point = worldToScreen(cloud.x, cloud.y, scene, cloud.z);
        const radius = cloud.r * point.scale;
        if (point.x < -radius || point.x > width + radius || point.y < -radius || point.y > height + radius) continue;

        const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
        gradient.addColorStop(0, `hsla(${scene.hueA}, 95%, 70%, ${cloud.alpha})`);
        gradient.addColorStop(0.52, `hsla(${scene.hueB}, 90%, 64%, ${cloud.alpha * 0.55})`);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawSpiralArms(time, scene) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let arm = 0; arm < 5; arm += 1) {
        ctx.beginPath();
        for (let i = 0; i < 180; i += 1) {
            const radius = 150 + i * 25;
            const angle = arm * ((Math.PI * 2) / 5) + radius * 0.0017 + time * 0.000018;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius * 0.54;
            const point = worldToScreen(x, y, scene, 0.48);
            if (i === 0) ctx.moveTo(point.x, point.y);
            else ctx.lineTo(point.x, point.y);
        }
        ctx.strokeStyle = `hsla(${arm % 2 ? scene.hueA : scene.hueB}, 95%, 70%, 0.045)`;
        ctx.lineWidth = 24 * scene.zoom;
        ctx.stroke();
    }
    ctx.restore();
}

function drawStars(time, scene) {
    const warp = clamp(Math.abs(scrollVelocity) / 38, 0, 1);
    const streakX = -Math.sign(scrollVelocity || 1) * (28 + warp * 90);
    const streakY = 16 + warp * 38;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of stars) {
        const orbitShift = time * 0.000018 * (star.arm % 2 ? 1 : -1);
        const p = worldToScreen(
            star.x * Math.cos(orbitShift) - star.y * Math.sin(orbitShift),
            star.x * Math.sin(orbitShift) + star.y * Math.cos(orbitShift),
            scene,
            star.z
        );
        if (p.x < -90 || p.x > width + 90 || p.y < -90 || p.y > height + 90) continue;

        const twinkle = (Math.sin(time * 0.0022 + star.twinkle) + 1) / 2;
        const alpha = clamp((0.18 + star.z * 0.6 + twinkle * 0.36) * (0.64 + warp * 0.64), 0, 1);
        const hue = mixHue(scene.hueA, scene.hueB, star.arm / 5) + star.hueShift;
        const radius = Math.max(0.42, star.size * (0.7 + star.z) * (1 + scene.zoom * 1.35));

        if (warp > 0.08 && star.z > 0.42) {
            ctx.beginPath();
            ctx.strokeStyle = `hsla(${hue}, 95%, 78%, ${alpha * warp * 0.38})`;
            ctx.lineWidth = Math.max(1, radius * 0.8);
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + streakX * star.z, p.y + streakY * star.z);
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.fillStyle = `hsla(${hue}, 96%, 78%, ${alpha})`;
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawPlanet(planet, scene, alpha = 1) {
    if (!planet) return;
    const p = worldToScreen(planet.x, planet.y, scene, 1);
    const r = planet.r * p.scale * 1.9;
    if (p.x < -r || p.x > width + r || p.y < -r || p.y > height + r) return;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);

    if (planet.ring) {
        ctx.save();
        ctx.rotate(-0.38 + scene.rotation * 0.4);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        ctx.lineWidth = Math.max(1, r * 0.04);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    const sphere = ctx.createRadialGradient(-r * 0.32, -r * 0.36, 0, 0, 0, r);
    sphere.addColorStop(0, "rgba(255,255,255,0.96)");
    sphere.addColorStop(0.16, planet.c1);
    sphere.addColorStop(0.72, planet.c2);
    sphere.addColorStop(1, "rgba(1, 3, 12, 0.98)");
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(247, 251, 255, 0.86)";
    ctx.font = `800 ${clamp(r * 0.16, 11, 18)}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(planet.label, 0, r + 30);
    ctx.restore();
}

function drawWormhole(time, scene, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(width / 2, height / 2);
    ctx.rotate(time * 0.00022 + scene.rotation);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 18; i += 1) {
        const phase = ((time * 0.00028 + i / 18 + smoothProgress) % 1);
        const r = lerp(34, Math.max(width, height) * 0.76, phase);
        ctx.strokeStyle = `hsla(${mixHue(scene.hueA, scene.hueB, phase)}, 96%, 68%, ${(1 - phase) * 0.18})`;
        ctx.lineWidth = lerp(5, 0.5, phase);
        ctx.beginPath();
        ctx.ellipse(0, 0, r, r * 0.38, phase * Math.PI, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

function drawConstellation(scene, alpha) {
    if (alpha <= 0.01) return;
    const nodes = [
        [-200, -130], [-70, -220], [80, -120], [220, -190], [300, 0],
        [110, 80], [-60, 50], [-190, 140], [10, 220], [230, 190]
    ];

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(width / 2, height / 2);
    ctx.strokeStyle = "rgba(127, 255, 214, 0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    nodes.forEach(([x, y], index) => {
        const px = x * Math.min(width / 820, 1.15);
        const py = y * Math.min(height / 660, 1.1);
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    });
    ctx.stroke();

    nodes.forEach(([x, y], index) => {
        const px = x * Math.min(width / 820, 1.15);
        const py = y * Math.min(height / 660, 1.1);
        ctx.fillStyle = `hsla(${index % 2 ? scene.hueA : scene.hueB}, 95%, 78%, 0.92)`;
        ctx.beginPath();
        ctx.arc(px, py, index % 3 === 0 ? 3.4 : 2.4, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}

function drawGate(time, scene, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(width / 2, height * 0.52);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 9; i += 1) {
        const r = 70 + i * 42 + Math.sin(time * 0.001 + i) * 7;
        ctx.strokeStyle = `hsla(${mixHue(scene.hueA, scene.hueB, i / 9)}, 96%, 68%, ${0.22 - i * 0.018})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

function drawSectorFeatures(time, scene) {
    const currentAlpha = 1 - scene.t;
    const nextAlpha = scene.t;
    drawPlanet(scene.current.planet, scene, currentAlpha);
    drawPlanet(scene.next.planet, scene, nextAlpha);
    drawWormhole(time, scene, (scene.current.wormhole ? currentAlpha : 0) + (scene.next.wormhole ? nextAlpha : 0));
    drawConstellation(scene, (scene.current.constellation ? currentAlpha : 0) + (scene.next.constellation ? nextAlpha : 0));
    drawGate(time, scene, (scene.current.gate ? currentAlpha : 0) + (scene.next.gate ? nextAlpha : 0));
}

function draw(time = 0) {
    smoothProgress = lerp(smoothProgress, scrollProgress, 0.14);
    scrollVelocity *= 0.92;

    const scene = getScene();
    drawBackdrop(time, scene);
    drawDust(scene);
    drawSpiralArms(time, scene);
    drawStars(time, scene);
    drawSectorFeatures(time, scene);

    if (sectorName.textContent !== scene.name) {
        sectorName.textContent = scene.name;
        sectorKicker.textContent = scene.kicker;
    }

    if (!paused) {
        rafId = requestAnimationFrame(draw);
    }
}

function startAnimation() {
    if (rafId || reduceMotion.matches) return;
    paused = false;
    body.classList.remove("motion-paused");
    rafId = requestAnimationFrame(draw);
}

function stopAnimation() {
    paused = true;
    body.classList.add("motion-paused");
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
}

function updateMotionButton() {
    const isPaused = body.classList.contains("motion-paused");
    motionToggle.setAttribute("aria-label", isPaused ? "Play animations" : "Pause animations");
    motionToggle.setAttribute("title", isPaused ? "Play animations" : "Pause animations");
    motionToggle.innerHTML = isPaused
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"></polygon></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>`;
}

function handleScroll() {
    const now = performance.now();
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const currentY = window.scrollY;
    scrollProgress = maxScroll > 0 ? currentY / maxScroll : 0;
    smoothProgress = lerp(smoothProgress, scrollProgress, 0.32);
    progressBar.style.transform = `scaleX(${scrollProgress})`;
    navHeader.classList.toggle("scrolled", currentY > 24);
    root.style.setProperty("--grid-shift", `${currentY * -0.16}px`);
    root.style.setProperty("--warp", `${clamp(Math.abs(scrollVelocity) / 34, 0, 1)}`);

    const dt = Math.max(16, now - lastScrollTime);
    scrollVelocity = (currentY - lastScrollY) / dt * 16.67;
    lastScrollY = currentY;
    lastScrollTime = now;

    if (paused && !reduceMotion.matches) draw(now);

    const instantScene = getScene(scrollProgress);
    sectorName.textContent = instantScene.name;
    sectorKicker.textContent = instantScene.kicker;
}

function setupReveals() {
    const reveals = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
        reveals.forEach((item) => item.classList.add("visible"));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.15 });

    reveals.forEach((item, index) => {
        item.style.transitionDelay = `${Math.min(index % 8, 7) * 45}ms`;
        observer.observe(item);
    });
}

function setupTiltCards() {
    const cards = document.querySelectorAll(".tilt-card, .member-card, .join-form");
    cards.forEach((card) => {
        card.addEventListener("pointermove", (event) => {
            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const rotateY = ((x / rect.width) - 0.5) * 4;
            const rotateX = ((y / rect.height) - 0.5) * -4;
            card.style.setProperty("--mx", `${x}px`);
            card.style.setProperty("--my", `${y}px`);
            if (card.classList.contains("tilt-card")) {
                card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
            }
        });

        card.addEventListener("pointerleave", () => {
            card.style.removeProperty("--mx");
            card.style.removeProperty("--my");
            if (card.classList.contains("tilt-card")) {
                card.style.transform = "";
            }
        });
    });
}

function setupNavigation() {
    hamburger.addEventListener("click", () => {
        const isOpen = navMenu.classList.toggle("open");
        hamburger.classList.toggle("active", isOpen);
        hamburger.setAttribute("aria-expanded", String(isOpen));
    });

    navMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            navMenu.classList.remove("open");
            hamburger.classList.remove("active");
            hamburger.setAttribute("aria-expanded", "false");
        });
    });
}

function setupForm() {
    const form = document.getElementById("joinForm");
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const email = document.getElementById("emailInput").value.trim();
        if (!email || !email.includes("@")) {
            alert("Please enter a valid email address.");
            return;
        }
        alert("Your application has been submitted. Thank you!");
        form.reset();
    });
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("pointermove", (event) => {
    pointer = { x: event.clientX, y: event.clientY, active: true };
}, { passive: true });
window.addEventListener("pointerleave", () => {
    pointer.active = false;
});

motionToggle.addEventListener("click", () => {
    if (body.classList.contains("motion-paused")) {
        startAnimation();
    } else {
        stopAnimation();
    }
    updateMotionButton();
});

reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) stopAnimation();
    else startAnimation();
    updateMotionButton();
});

resizeCanvas();
setupNavigation();
setupReveals();
setupTiltCards();
setupForm();
handleScroll();

if (paused) {
    stopAnimation();
    draw(0);
} else {
    startAnimation();
}
updateMotionButton();
