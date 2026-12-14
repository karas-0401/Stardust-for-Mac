type GL = WebGLRenderingContext | WebGL2RenderingContext

export async function compileProgram(
  gl: GL,
  vertexSource: string,
  fragmentSource: string,
  signal: AbortSignal,
): Promise<WebGLProgram> {
  signal.throwIfAborted()
  const extension = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  const vertex = gl.createShader(gl.VERTEX_SHADER)
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)
  let complete = false
  try {
    if (!program || !vertex || !fragment) throw new Error('Unable to allocate WebGL program')
    gl.shaderSource(vertex, vertexSource)
    gl.shaderSource(fragment, fragmentSource)
    gl.compileShader(vertex)
    gl.compileShader(fragment)
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    gl.flush()
    await new Promise<void>((resolve, reject) => {
      let timer: number
      const deadline = performance.now() + 1000
      const cleanup = () => {
        window.clearTimeout(timer)
        signal.removeEventListener('abort', abort)
      }
      const abort = () => { cleanup(); reject(signal.reason) }
      const poll = () => {
        if (signal.aborted) { abort(); return }
        if (gl.isContextLost()) {
          cleanup()
          reject(new Error('WebGL context lost during compilation'))
        } else if (!extension
          || gl.getProgramParameter(program, extension.COMPLETION_STATUS_KHR)
          || performance.now() >= deadline) {
          // Some drivers leave cached programs' completion flag false until
          // LINK_STATUS is read. Bound polling, then validate once below.
          cleanup()
          resolve()
        } else {
          timer = window.setTimeout(poll, 16)
        }
      }
      signal.addEventListener('abort', abort, { once: true })
      // Yield even without the extension so the loading poster can paint.
      timer = window.setTimeout(poll, 0)
    })
    signal.throwIfAborted()
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program)
        || gl.getShaderInfoLog(vertex) || gl.getShaderInfoLog(fragment)
        || 'Unable to link WebGL program')
    }
    complete = true
    return program
  } finally {
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    if (!complete && program) gl.deleteProgram(program)
  }
}
