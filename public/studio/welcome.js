(() => {
  const storageKey = 'studio.welcome.v1';
  const page = new URL(location.href);
  const replay = page.searchParams.get('welcome') === '1';
  const stores = ['localStorage', 'sessionStorage'];
  if (replay) {
    page.searchParams.delete('welcome');
    history.replaceState(history.state, '', page);
  } else {
    for (const kind of stores) {
      try { if (window[kind].getItem(storageKey) === 'seen') return; } catch {}
    }
  }
  if (!window.HTMLDialogElement?.prototype.showModal || document.getElementById('welcome')) return;

  const dialog = document.createElement('dialog');
  dialog.id = 'welcome';
  dialog.setAttribute('aria-labelledby', 'welcome-title');
  dialog.setAttribute('aria-describedby', 'welcome-copy');
  dialog.innerHTML = `
    <div class="w-art">
      <svg class="w-grid" viewBox="0 0 456 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id="w-lines" x="228" y="146" width="72" height="36" patternUnits="userSpaceOnUse">
            <path d="M0 0 72 36 M0 36 72 0" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width=".75"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#w-lines)"/>
        <g fill="none" stroke="currentColor" stroke-width="1">
          <path opacity=".36" d="M0 32 456 260M0 260 456 32" stroke-dasharray="2 6" />
          <path opacity=".7" d="M81 74h6m-3 -3v6m285 -3h6m-3 -3v6M81 218h6m-3 -3v6m285 -3h6m-3 -3v6"/>
        </g>
      </svg>
      <button class="w-cube" type="button" aria-label="Assemble the Studio cube">
        <span class="w-object" aria-hidden="true"></span>
      </button>
    </div>
    <div class="w-body">
      <h2 id="welcome-title">Welcome to Studio</h2>
      <div id="welcome-copy">
        <p>This is where my AI agent and I build and review our 3D experiments.</p>
        <p>Spin a model, replay an animation, or listen to the hum of a portal.</p>
      </div>
      <button type="button" class="w-enter" autofocus>Explore Studio</button>
    </div>
    <button class="w-close" type="button" aria-label="Close welcome">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
        <path d="M5 5l10 10M15 5 5 15" />
      </svg>
    </button>`;
  const cube = dialog.querySelector('.w-cube');
  const object = cube.firstElementChild;
  // Each tile is a physically lit part of the same orthographic render. Project its
  // displacement from the exploded view to the assembled position, back to front.
  const positions = [
    [-.575,.575,-.6],[-.61,-.61,-.61],[.61,.61,-.61],[-.635,.635,.74],
    [.64,-.64,-.64],[-.715,-.715,.725],[.718,.718,.725],[.69,-.69,.75]
  ];
  positions.forEach((v, i) => {
    const [x,y,z] = v.map(n => Math.sign(n)*.516 - n);
    const part = document.createElement('i');
    part.style.backgroundPosition = (i%4*100/3)+'% '+(i<4 ? 0 : 100)+'%';
    part.style.setProperty('--dx', (x*.8+y*.6)*100/4.5+'%');
    part.style.setProperty('--dy', (x*.28-y*.374-z*.884)*100/4.5+'%');
    part.style.setProperty('--lag', (i%4)*19+'ms');
    object.append(part);
  });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  cube.onclick = () => {
    const joined = cube.classList.toggle('joined');
    cube.setAttribute('aria-label', joined ? 'Take the Studio cube apart' : 'Assemble the Studio cube');
    cube.classList.remove('arriving');
  };

  let closing = false;
  function dismiss() {
    if (closing) return;
    closing = true;
    for (const kind of stores) {
      try { window[kind].setItem(storageKey, 'seen'); break; } catch {}
    }
    const finish = () => {
      if (dialog.open) dialog.close();
    };
    if (motion.matches) return finish();
    dialog.classList.add('leaving');
    setTimeout(finish, 175);
  }
  for (const button of dialog.querySelectorAll('.w-close, .w-enter')) button.onclick = dismiss;
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    dismiss();
  });
  function outside(e) {
    const rect = dialog.getBoundingClientRect();
    return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
  }
  let startedOutside = false;
  dialog.onpointerdown = e => { startedOutside = outside(e); };
  dialog.onclick = e => {
    if (e.target === dialog && startedOutside && outside(e)) dismiss();
    startedOutside = false;
  };
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  if (!motion.matches) cube.classList.add('arriving');
  // A fresh tab can report keyboard focus even when opened by a pointer.
  // Show the ring as soon as the visitor uses the keyboard.
  dialog.classList.add('initial-focus');
  dialog.addEventListener('keydown', () => dialog.classList.remove('initial-focus'), { once:true });
  dialog.showModal();
})();
