// Wind in the opening scenery: the painted branches, blossoms and hanging strands sway.
// They are a layer of their own (dahan.webp), so sky, sun and mountains stay put.
// Without WebGL (or with reduced motion) the plain picture simply stays as it is.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const TOP = .56; // nothing below this part of the picture moves, so it is never drawn
  const vertex = `attribute vec2 p; varying vec2 uv;
    void main() { uv = vec2(p.x, p.y * ${TOP}); gl_Position = vec4(p.x*2. - 1., 1. - uv.y*2., 0., 1.); }`;
  const fragment = `precision highp float; varying vec2 uv; uniform sampler2D art; uniform float t, force;
    void main() {
      float leaf = force * smoothstep(0., .07, uv.x) * smoothstep(1., .93, uv.x) * smoothstep(0., .04, uv.y) * smoothstep(${TOP}, .5, uv.y);
      float hang = smoothstep(.18, .46, uv.y);                 // strands swing most at their tips
      float gust = .6 + .4 * sin(t*.55 - uv.x*2.6);            // the breeze crosses from left to right
      float sway = sin(t*1.25 - uv.x*4.2 - uv.y*3.) + .3 * sin(t*2.1 - uv.x*7.);
      vec2 d = vec2(sway * gust * (.0055 + .015*hang), sin(t*1.5 - uv.x*5.) * gust * .0032);
      d += vec2(sin(t*3.1 + uv.x*24. + uv.y*15.), cos(t*2.7 + uv.x*19. - uv.y*21.)) * .0013;
      gl_FragColor = texture2D(art, uv - d*leaf);
    }`;

  function load(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  function paint(scene, art) {
    const canvas = document.createElement('canvas');
    canvas.width = art.naturalWidth;
    canvas.height = art.naturalHeight;
    const gl = canvas.getContext('webgl', {alpha:true, antialias:false, depth:false});
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,0, 1,0, 0,1, 1,1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    }
    const time = gl.getUniformLocation(program, 't'), force = gl.getUniformLocation(program, 'force');
    const still = scene.querySelector('.branches');
    canvas.addEventListener('webglcontextlost', () => { canvas.remove(); still.hidden = false; });
    scene.append(canvas);
    return clock => {
      still.hidden = !gl.isContextLost(); // the moving branches take the place of the still ones
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(time, clock);
      gl.uniform1f(force, Math.min(1, clock / 1.5));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
  }

  load('/assets/dahan.webp').then(art => {
    const welcome = document.getElementById('welcome');
    const gate = document.getElementById('gate');
    const beyond = gate.querySelector('.gate-view');
    const drawGate = paint(gate.querySelector('.scenery'), art);
    const drawPage = paint(welcome.querySelector('.intro-arch .scenery'), art);
    let clock = 0, last = 0;
    function frame(now) {
      if (welcome.hidden) return; // the invitation is open, the scenery is gone for good
      requestAnimationFrame(frame);
      const passed = now - last;
      if (passed < 30) return; // a breeze needs no more than 30 pictures a second
      last = now;
      if (welcome.classList.contains('paused')) return;
      clock += Math.min(passed, 100) / 1000;
      // Both share one clock, so the leaves line up while one view dissolves into the other.
      if (!gate.hidden) drawGate?.(clock);
      if (gate.hidden || getComputedStyle(beyond).opacity < 1) drawPage?.(clock);
    }
    requestAnimationFrame(frame);
  }).catch(() => {});
})();
