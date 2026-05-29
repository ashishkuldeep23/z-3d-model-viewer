# PROJECT

Build a production-grade custom 3D model viewer with AR support using:
- React
- TypeScript
- Three.js
- Vite

The viewer must work consistently across:
- Desktop
- Android
- iOS Safari

The architecture must be modular, scalable, and optimized for performance.

---

# PRIMARY GOALS

1. Load GLB models reliably
2. Support AR on Android and iOS
3. Prevent crashes on low-end devices
4. Keep rendering smooth on mobile
5. Provide reusable architecture

---

# TECHNICAL RULES

- Use TypeScript everywhere
- Use functional React components
- Use modular architecture
- Avoid monolithic files
- Prefer composition over inheritance

---

# PERFORMANCE RULES

Always:
- dispose geometries
- dispose materials
- dispose textures
- cleanup render loops
- remove event listeners
- use requestAnimationFrame carefully

Must support:
- dynamic DPR scaling
- low-end GPU detection
- reduced rendering quality on mobile

Avoid:
- unnecessary re-renders
- excessive shadow maps
- huge texture memory

---

# MODEL RULES

Primary format:
- GLB

AR fallback:
- USDZ for iOS

Must support:
- DRACO compressed models
- KTX2 textures

---

# AR RULES

Android:
- Scene Viewer / WebXR

iOS:
- Quick Look + USDZ

Desktop:
- graceful fallback

Never:
- assume AR support exists
- crash if AR unsupported

---

# UI RULES

Must include:
- loading state
- error state
- fullscreen toggle
- reset camera
- auto rotate toggle

Must work with:
- touch
- mouse
- trackpad

---

# EDGE CASES

Always handle:
- failed model load
- missing textures
- unsupported browser
- WebGL context loss
- resize events
- orientation changes
- slow network
- corrupt GLB
- missing USDZ
- Safari quirks

---

# CODE QUALITY

Code must:
- be production ready
- avoid duplicated logic
- separate concerns
- use helper utilities
- use typed interfaces

Avoid:
- any
- magic values
- deeply nested logic

---

# DONE WHEN

The project is complete only if:
- model loads correctly
- mobile interaction works
- AR launches correctly
- no memory leaks
- cleanup works
- responsive on all devices
- TypeScript has no errors
- build succeeds