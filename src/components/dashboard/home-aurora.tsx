import { useEffect, useRef } from "react";

const fragment = `
precision highp float;
varying vec2 uv;
uniform float time;

float hash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
}

float cloud(vec2 p) {
  float n = 0.0, weight = .54;
  for (int i=0; i<5; i++) {
    n += weight * noise(p);
    p = mat2(1.7,1.1,-1.1,1.7)*p + 5.0;
    weight *= .5;
  }
  return n;
}

void main() {
  vec2 p = uv * vec2(4.5,3.5);
  float warp = cloud(p + vec2(time,-time*.6));
  float mist = cloud(p + vec2(warp*2.2,warp*3.0+time));
  float edge = length((uv-.5)*vec2(1.55,1.9));
  float glow = smoothstep(.43,1.15,edge + (mist-.5)*.55);
  vec3 color = mix(vec3(.44,.20,1.),vec3(1.,.32,.64),
                   smoothstep(.19,.94,uv.x+.24*(warp-.5)));
  gl_FragColor = vec4(color,glow*(.32+mist)*mix(1.,.52,uv.y));
}`;

export function HomeAurora() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;
    const program = gl.createProgram();
    if (!program) return;
    const attach = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    };
    attach(gl.VERTEX_SHADER, `
      attribute vec2 point;
      varying vec2 uv;
      void main(){ uv=point*.5+.5; gl_Position=vec4(point,0.,1.); }
    `);
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    const time = gl.getUniformLocation(program, "time");
    let timer: number;
    let tick = 0;
    const draw = () => {
      clearTimeout(timer);
      if (document.hidden || gl.isContextLost()) return;
      const mobile = canvas.clientWidth < 720;
      const fps = mobile ? 15 : 24;
      gl.uniform1f(time, tick);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.ready = "true";
      if (!motion.matches && canvas.clientWidth) {
        tick += .085 / fps;
        timer = window.setTimeout(draw, 1000 / fps);
      }
    };
    const observer = new ResizeObserver(() => {
      const scale = Math.min(.5, 560 / Math.max(canvas.clientWidth, canvas.clientHeight, 1));
      canvas.width = Math.max(1, canvas.clientWidth * scale);
      canvas.height = Math.max(1, canvas.clientHeight * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    });
    observer.observe(canvas);
    motion.addEventListener("change", draw);
    document.addEventListener("visibilitychange", draw);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener("change", draw);
      document.removeEventListener("visibilitychange", draw);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);
  return <canvas className="home-aurora" ref={ref} aria-hidden="true" />;
}
