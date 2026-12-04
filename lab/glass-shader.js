/* Original GoreeCloud UI experiment. MIT (repository license).
 * Analytic refraction of synthetic geometry only; no imported Apple/Glisse
 * implementation, DOM capture, media texture, readback or animation loop.
 */
export const vertexSource = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

export const fragmentSource = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float dark;
out vec4 pixel;
float roundedBox(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x,q.y),0.0) - radius;
}
float scene(vec2 p) {
  float wave = sin(p.x*15.0 + p.y*9.0);
  float stripe = smoothstep(-0.09, 0.09, wave);
  return mix(0.22, 0.88, stripe);
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5*resolution) / resolution.y;
  float aspect = resolution.x / resolution.y;
  vec2 size = vec2(min(0.36*aspect, 0.72), 0.28);
  float d = roundedBox(p, size, 0.14);
  float inside = 1.0 - smoothstep(-0.006, 0.006, d);
  float edge = 1.0 - smoothstep(0.0, 0.12, abs(d));
  vec2 normal = normalize(p + vec2(0.00001));
  vec2 displaced = p + normal * 0.12 * edge;
  float refracted = 0.0;
  for(int i=-2; i<=2; ++i) {
    refracted += scene(displaced + vec2(float(i)*0.009,0.0))*0.2;
  }
  float tint = mix(0.89,0.16,dark);
  float lens = mix(refracted,tint,0.48);
  lens += edge * 0.16 * (0.5 + 0.5*normal.y);
  float value = mix(scene(p),clamp(lens,0.0,1.0),inside);
  pixel = vec4(vec3(value),1.0);
}`;

export function shaderAllowed({requested=false, reduced=false, conserve=false,
  forced=false, contrast=false, reducedMotion=false, reducedData=false}={}) {
  return Boolean(requested && !reduced && !conserve && !forced && !contrast && !reducedMotion && !reducedData);
}

export function drawSyntheticLens(canvas, dark=false) {
  const gl = canvas.getContext("webgl2", {
    alpha:false, antialias:false, depth:false, stencil:false,
    preserveDrawingBuffer:false, powerPreference:"low-power"
  });
  if (!gl || gl.isContextLost()) return false;
  let vertex, fragment, program, buffer;
  const compile = (type, source) => {
    const shader=gl.createShader(type);
    if(!shader) return null;
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };
  try {
    vertex=compile(gl.VERTEX_SHADER,vertexSource);
    fragment=compile(gl.FRAGMENT_SHADER,fragmentSource);
    if(!vertex||!fragment) return false;
    program=gl.createProgram();
    if(!program) return false;
    gl.attachShader(program,vertex); gl.attachShader(program,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return false;
    buffer=gl.createBuffer();
    if(!buffer) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(program,"position");
    if(position<0) return false;
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(gl.getUniformLocation(program,"resolution"),canvas.width,canvas.height);
    gl.uniform1f(gl.getUniformLocation(program,"dark"),dark?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.disableVertexAttribArray(position);
    return !gl.isContextLost() && gl.getError()===gl.NO_ERROR;
  } finally {
    gl.useProgram(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    if(buffer)gl.deleteBuffer(buffer);
    if(program)gl.deleteProgram(program);
    if(vertex)gl.deleteShader(vertex);
    if(fragment)gl.deleteShader(fragment);
  }
}
