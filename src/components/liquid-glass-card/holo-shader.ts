// WebGL holo shader extracted from the original Dawn of Kings card.
// Returns a cleanup function or null if WebGL is unavailable.

export interface HoloState {
  px: number;
  py: number;
  hov: number;
  intensity?: number;
  paletteShift?: number;
}

export interface HoloOptions {
  intensity?: number; // 0..1 base intensity multiplier (fallback if state.intensity is undefined)
  paletteShift?: number; // hue rotation 0..1
}


const vertexShaderSource = `
  attribute vec2 p;
  void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const fragmentShaderSource = `
  precision highp float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_ptr;
  uniform float u_hov;
  uniform float u_intensity;
  uniform float u_paletteShift;

  float hash(vec2 p){
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p){
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  vec3 palette(float t){
    return vec3(0.5) + 0.5 * cos(6.28318 * (t + u_paletteShift + vec3(0.0, 0.10, 0.22)));
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    vec2 p = uv - 0.5;
    p.x *= u_res.x / u_res.y;

    float n1 = noise(uv * 3.2 + u_time * 0.05);
    float n2 = noise(uv * 7.0 - u_time * 0.03);

    float ang = uv.x * 1.35 - uv.y * 1.0 + (u_ptr.x - 0.5) * 2.0 + n1 * 0.4;
    vec3 irid = palette(ang * 0.55 + n2 * 0.15);

    float sweepA = exp(-16.0 * abs(dot(p, normalize(vec2(0.9, 0.15))) - (u_ptr.x - 0.5) * 1.2));
    float sweepB = exp(-18.0 * abs(dot(p, normalize(vec2(-0.7, 0.35))) + (u_ptr.y - 0.5) * 1.3));

    float foil = (pow(0.5 + 0.5 * sin(ang * 11.0 + n2 * 2.0), 2.2) * 0.18 + sweepA * 0.36 + sweepB * 0.18) * (0.25 + 0.75 * u_hov);

    float edge = smoothstep(0.78, 0.18, length(p));
    vec3 col = mix(vec3(0.0), irid, foil) * edge;

    float topBloom = smoothstep(0.62, 0.12, distance(uv, vec2(0.5, 0.12))) * 0.18;
    col += vec3(0.16, 0.17, 0.24) * topBloom;
    col += irid * sweepA * 0.08 * u_hov;

    gl_FragColor = vec4(col * u_intensity, 0.85);
  }
`;

export function initHoloShader(
  canvas: HTMLCanvasElement,
  state: HoloState,
  options: HoloOptions = {},
): (() => void) | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true });
  if (!gl) return null;

  const intensity = options.intensity ?? 1;
  const paletteShift = options.paletteShift ?? 0;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShaderSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShaderSource));
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_res");
  const uTime = gl.getUniformLocation(program, "u_time");
  const uPtr = gl.getUniformLocation(program, "u_ptr");
  const uHov = gl.getUniformLocation(program, "u_hov");
  const uIntensity = gl.getUniformLocation(program, "u_intensity");
  const uPalette = gl.getUniformLocation(program, "u_paletteShift");

  const fit = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  fit();
  window.addEventListener("resize", fit);

  let rafId = 0;
  let running = true;
  let flashUntil = 0;
  let nextFlash = performance.now() + 6000 + Math.random() * 6000;

  const render = (time: number) => {
    if (!running) return;
    // Random rare "flash" event — boosts hov briefly
    if (time > nextFlash) {
      flashUntil = time + 400;
      nextFlash = time + 6000 + Math.random() * 8000;
    }
    const flash = time < flashUntil ? 1 : 0;
    const liveIntensity = state.intensity ?? intensity;
    const livePalette = state.paletteShift ?? paletteShift;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, time * 0.001);
    gl.uniform2f(uPtr, state.px, 1.0 - state.py);
    gl.uniform1f(uHov, Math.max(state.hov, 0.18) + flash * 0.5);
    gl.uniform1f(uIntensity, liveIntensity);
    gl.uniform1f(uPalette, livePalette);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    rafId = requestAnimationFrame(render);

  };
  rafId = requestAnimationFrame(render);

  return () => {
    running = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", fit);
  };
}
