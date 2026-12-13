export function bindInput(canvas, state, cam, sfx, pipe, hud) {
  const keys = new Set(),
    stick = document.querySelector('.stick'),
    puck = stick.querySelector('b')
  let drag = null,
    joy = null,
    wx = 0,
    wz = 0,
    hold = null
  const motion = document.querySelector('#motion')
  function reduce() {
    cam.reduce(motion.checked)
    pipe.reduce(motion.checked)
  }
  motion.checked = matchMedia('(prefers-reduced-motion: reduce)').matches
  reduce()
  motion.onchange = reduce
  function release() {
    keys.clear()
    hold = drag = joy = null
    wx = wz = 0
    puck.style.transform = ''
  }
  function pause(val) {
    state.paused = val
    release()
    hud.menu(val, state.g)
    if (val) sfx.ctx.suspend()
    else sfx.unlock()
  }
  function audio() {
    sfx.toggle()
    hud.mute(sfx.muted)
  }
  function act(key) {
    if (!state.paused) {
      sfx.unlock()
      state.g.press(key)
      hud.hideHints()
    }
  }
  document.querySelector('#swap').onclick = () => act('swap')
  document.querySelector('#audio').onclick = audio
  document.querySelector('#help').onclick = document.querySelector('#pause').onclick = () => pause(true)
  document.querySelector('#resume').onclick = () => pause(false)
  document.querySelector('#reset').onclick = () => {
    state.reset()
    pause(false)
  }
  function pointerDown(e) {
    if (state.paused) return
    const move = e.currentTarget.dataset.move
    if (e.button === 2 || e.button === 1 || (!move && e.pointerType === 'touch')) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      state.lock = false
      hud.hideHints()
    } else if (!move || move === 'attack') {
      hold = e.pointerId
      act('attack')
    } else act(move)
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!state.paused) cam.zoom(e.deltaY)
    },
    { passive: true },
  )
  for (const b of document.querySelectorAll('.skill')) {
    b.addEventListener('pointerdown', pointerDown)
    b.addEventListener('click', (e) => {
      if (e.detail === 0) act(b.dataset.move)
    })
  }
  function steer(e) {
    let box = stick.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2,
      z = e.clientY - box.top - box.height / 2
    const scale = box.width * 0.34,
      d = Math.max(Math.hypot(x, z), scale)
    wx = x / d
    wz = z / d
    puck.style.transform = 'translate(' + wx * scale + 'px,' + wz * scale + 'px)'
  }
  stick.addEventListener('pointerdown', (e) => {
    joy = e.pointerId
    stick.setPointerCapture(joy)
    steer(e)
  })
  window.addEventListener('pointermove', (e) => {
    if (joy === e.pointerId) steer(e)
    if (e.pointerId !== drag?.id) return
    cam.orbit(e.clientX - drag.x, e.clientY - drag.y)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  function up(e) {
    if (hold === e.pointerId) hold = null
    if (drag?.id === e.pointerId) drag = null
    if (joy === e.pointerId) {
      joy = null
      wx = 0
      wz = 0
      puck.style.transform = ''
    }
  }
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
  const hotkeys = {
    KeyV: 'swap',
    KeyQ: 'q',
    KeyE: 'e',
    KeyF: 'f',
    KeyR: 'r',
    Digit1: 'q',
    Digit2: 'e',
    Digit3: 'f',
    Digit4: 'r',
    Space: 'dash',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (e.code === 'Escape' || e.code === 'KeyH' || e.code === 'KeyP') {
      e.preventDefault()
      pause(!state.paused)
      return
    }
    if (state.paused) return
    if (e.code === 'KeyM') audio()
    if (e.code === 'Tab') {
      state.lock = !state.lock
      e.preventDefault()
    }
    if (hotkeys[e.code]) {
      e.preventDefault()
      act(hotkeys[e.code])
    }
    if (e.code === 'KeyJ') act('attack')
    keys.add(e.code)
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) hud.hideHints()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true)
  })
  window.addEventListener(
    'pointerdown',
    () => {
      if (!state.paused) sfx.unlock()
    },
    { capture: true },
  )
  window.addEventListener(
    'keydown',
    () => {
      if (!state.paused) sfx.unlock()
    },
    { capture: true },
  )
  return {
    pause,
    get lock() {
      return state.lock && !drag
    },
    read() {
      let u = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + wx,
        v = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + wz
      const length = Math.max(Math.hypot(u, v), 1),
        s = Math.sin(cam.yaw),
        c = Math.cos(cam.yaw)
      state.g.moveDir = u || v ? Math.atan2(u * c + v * s, v * c - u * s) : null
      return [(u * c + v * s) / length, (v * c - u * s) / length, hold !== null || keys.has('KeyJ')]
    },
  }
}
