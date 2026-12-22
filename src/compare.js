// Side-by-side mode: the original clip in YouTube's own player next to the 3D view, kept on the same clock.
// The player is only loaded from YouTube when this mode is opened.
const VIDEO = 'oAQ-ONdafHc', $ = (s) => document.querySelector(s);

/** S: app state {t, playing, speed}; setPlaying(bool): updates state and button; onLayout(): stage size changed */
export function createCompare(S, duration, setPlaying, onLayout) {
  let on = false, stacked = false, player = null, ready = false, state = -1, lastV = -1, until = 0; // after a jump, ignore old time reports until this moment (real time)
  const wait = (ms) => { until = performance.now() + ms; }, held = () => performance.now() < until;
  const msg = (t) => { $('#vmsg').textContent = t; $('#vmsg').hidden = !t; };
  const api = () => new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); });
  const fail = () => { msg('YouTube could not load the video here. Check the connection, then reopen this mode.'); ready = false; };

  /** Where the 3D picture goes, in CSS pixels. Both pictures are 16:9 and the same size. */
  function stage() {
    const W = innerWidth, H = innerHeight; if (!on) return { x: 0, y: 0, w: W, h: H };
    const g = 6, cap = 26, room = H - 76, w = Math.floor(stacked ? Math.min(W, ((room - g) / 2 - cap) * 16 / 9) : Math.min((W - g) / 2, (room - cap) * 16 / 9)), h = Math.round(w * 9 / 16);
    const tw = stacked ? w : w * 2 + g, th = stacked ? (h + cap) * 2 + g : h + cap, x = Math.round((W - tw) / 2), y = Math.max(0, Math.round((room - th) / 2)) + cap, put = (id, X, Y) => Object.assign($(id).style, { left: X + 'px', top: Y + 'px', width: w + 'px' });
    const r = stacked ? { x, y: y + h + g + cap, w, h } : { x: x + w + g, y, w, h }; put('#vid', x, y); $('#vid').style.height = h + 'px'; put('#capV', x, y - cap); put('#cap3', r.x, r.y - cap); return r;
  }
  async function open() {
    if (player) { if (ready) { player.seekTo(S.t, true); S.playing ? player.playVideo() : player.pauseVideo(); } return; }
    msg('Loading the original video…'); try { await api(); } catch { return fail(); } if (player) return;
    player = new window.YT.Player('yt', { width: '100%', height: '100%', videoId: VIDEO, playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, fs: 0, origin: location.origin }, events: {
      onReady: () => { ready = true; msg(''); player.mute(); player.setPlaybackRate(S.speed); player.seekTo(S.t, true); on && S.playing ? player.playVideo() : player.pauseVideo(); },
      onApiChange: () => { try { player.unloadModule('captions'); } catch { /* captions stay on */ } },
      onStateChange: (e) => { state = e.data; if (!on) return; if (state === 1 && !S.playing && !held()) setPlaying(true); if (state === 2 && S.playing && !held()) setPlaying(false); },
      onError: fail } });
  }
  function set(v) { on = v; document.body.classList.toggle('cmp', v); $('#cmp').classList.toggle('on', v); $('#cmp').setAttribute('aria-pressed', v); if (v) open(); else if (ready) player.pauseVideo(); onLayout(); }
  $('#cmp').onclick = () => set(!on);
  $('#stack').onclick = () => { stacked = !stacked; $('#stack').textContent = stacked ? 'Side by side' : 'Stack'; onLayout(); };
  $('#snd').onclick = () => { if (!ready) return; const m = player.isMuted(); m ? player.unMute() : player.mute(); $('#snd').textContent = m ? 'Mute' : 'Sound'; };

  return {
    get on() { return on; }, stage, set, get video() { return ready ? player.getCurrentTime() : null; },
    /** The video is the clock: the model runs freely between its time reports and is eased onto each new one. */
    step(dt) {
      if (!ready) { S.t += dt * S.speed; if (S.t >= duration) S.t = 0; return; }
      if (state !== 1) return; const v = player.getCurrentTime(); S.t += dt * S.speed;
      if (v !== lastV) { lastV = v; if (v >= duration || S.t >= duration) { S.t = 0; wait(600); player.seekTo(0, true); return; } const e = v - S.t; if (held() && Math.abs(e) > 1) return; S.t += Math.abs(e) > 0.25 ? e : e * 0.2; }
      S.t = Math.max(0, Math.min(duration - 0.001, S.t));
    },
    play(p) { if (on && ready) p ? player.playVideo() : player.pauseVideo(); }, seek(t) { if (on && ready) { wait(400); player.seekTo(t, true); if (!S.playing) player.pauseVideo(); } }, speed(v) { if (ready) player.setPlaybackRate(v); },
  };
}
