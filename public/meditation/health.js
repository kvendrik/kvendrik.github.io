import { duration } from './clock.js';

const steps = ['healthIntro','buildStep','reviewStep','verifyStep','manualStep','confirmedStep'];
const resumeKey = 'meditation.healthStep';

export function configureHealth({ appleMobile, read, save, getSession, checkpoint, open }) {
  const $ = id => document.getElementById(id);
  const stamp = new Intl.DateTimeFormat(undefined, {
    month:'short', day:'numeric', hour:'numeric', minute:'2-digit', second:'2-digit'
  });
  const button = $('healthButton'), dialog = $('health'), quick = $('quickLog');
  const copy = $('copySetup'), instructions = $('instructions');
  // Older versions could mark a failed launch as "opened" or "quick".
  // Preserve only states which required an explicit user confirmation.
  let state = appleMobile ? read('shortcutSetup') : null;
  if (appleMobile && state == null) {
    const previous = read('shortcut');
    if (previous === 'ready' || previous === 'verified') {
      state = previous === 'ready' ? 'saved' : 'verified';
      save('shortcutSetup',state);
    }
  }
  const configured = () => state === 'saved' || state === 'verified';
  let view, history = [], setup = false, byHand = false, retrying = false;
  let attempt, helpTimer, copyTimer;
  quick.checked = state === 'verified' && read('quickLog') === 'on';

  function direct() {
    const session = getSession();
    return state === 'verified' && quick.checked && !session.pendingLog && !!session.health();
  }
  function update(hasTime) {
    const session = getSession();
    button.hidden = session.mode === 'paused' && !hasTime;
    $('healthLabel').textContent = direct() ? 'Log to Health' :
      session.logged && !session.health() ? 'Logged' : 'Apple Health';
    button.setAttribute('aria-haspopup', direct() ? 'false' : 'dialog');
  }
  // Save the step in this tab only. Opening Shortcuts can evict a Safari tab.
  function remember() {
    try {
      sessionStorage.setItem(resumeKey,JSON.stringify({view,byHand}));
    } catch {}
  }
  function forget() {
    try { sessionStorage.removeItem(resumeKey) } catch {}
  }
  function setHelp(visible) {
    $('openHelp').hidden = !visible;
    $('returnHelp').setAttribute('aria-expanded',String(visible));
    // Scroll only the overflowing sheet. A short phone may otherwise show
    // nothing changing after a blocked app link.
    if (visible && dialog.scrollHeight > dialog.clientHeight) {
      dialog.scrollTo({
        top:dialog.scrollHeight,
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    }
  }
  function showActions(returned) {
    $('createShortcut').className = returned ? 'plain' : 'primary';
    $('created').className = returned ? 'primary' : 'plain';
  }
  function clearAttempt() {
    clearTimeout(helpTimer);
    attempt = null;
  }
  function offerHelp() {
    if (!attempt || attempt.away || !dialog.open || document.hidden) return;
    if (view === 'buildStep') setHelp(true);
    if (view === 'verifyStep') $('logHelp').hidden = false;
  }
  function watchHandoff() {
    // Let iOS follow the tapped link before changing its appearance or focus.
    // Remaining on this page is a reason to offer help, never proof of failure.
    clearAttempt();
    attempt = {away:false};
    helpTimer = setTimeout(offerHelp,1400);
  }
  document.addEventListener('visibilitychange',() => {
    if (!attempt) return;
    if (document.hidden) {
      clearTimeout(helpTimer);
      attempt.away = true;
    } else if (attempt.away) {
      // Switching apps doesn't tell us whether the shortcut was actually saved.
      if (view === 'buildStep') {
        showActions(true);
        setHelp(false);
      }
      $('logHelp').hidden = true;
      clearAttempt();
    }
  });

  function display(next, push = true) {
    clearAttempt();
    clearTimeout(copyTimer);
    $('copyAgain').textContent = 'Copy again';
    if (push && view && view !== next) history.push(view);
    view = next;
    const session = getSession(), log = session.health();
    const review = view === 'reviewStep';
    for (const id of steps) $(id).hidden = id !== view;
    $('healthBack').hidden = !history.length;
    $('summary').hidden = !log || !['reviewStep','verifyStep','manualStep'].includes(view);
    if (!$('summary').hidden) {
      $('activeTime').textContent = duration(log.seconds);
      $('timeNote').textContent = session.logged ? 'Additional time only' : 'Active time, including overtime and excluding breaks';
      $('fromTime').textContent = stamp.format(log.start);
      $('toTime').textContent = stamp.format(log.end);
    }
    $('pausedIntro').hidden = !log || !appleMobile;
    $('phoneSetup').hidden = !appleMobile;
    $('otherSetup').hidden = appleMobile;
    $('already').hidden = !appleMobile;
    $('manualTitle').textContent = log ? 'Add Mindful Minutes' : 'After your meditation';
    $('afterSit').hidden = !!log;
    $('manualConfirm').hidden = !log;
    $('manualLink').hidden = !appleMobile;
    $('manualPhone').hidden = appleMobile;
    $('desktopHint').hidden = appleMobile;
    $('enterManually').hidden = !(view === 'healthIntro' || view === 'verifyStep' || review);
    $('logHelp').hidden = true;
    $('enterManually').textContent = log ? 'Enter in Health instead' : 'How to enter a session manually';
    $('configureAgain').hidden = !appleMobile || !review;
    $('quickOption').hidden = state !== 'verified' || !(review || view === 'confirmedStep');
    if (view === 'buildStep') {
      $('withAI').hidden = byHand;
      $('withoutAI').hidden = !byHand;
      $('buildStatus').textContent = !appleMobile ? 'On your iPhone' :
        byHand ? 'Step 2 of 3 · Manual setup' : 'Step 2 of 3';
      $('buildStatus').className = appleMobile ? 'step step2' : '';
      $('manualPlus').hidden = appleMobile;
      $('desktopFinish').hidden = appleMobile;
      $('copyRow').hidden = byHand;
      $('copyStatus').textContent = 'Instructions copied';
      $('createShortcut').hidden = $('created').hidden = $('returnHelp').hidden = !appleMobile;
      showActions(false);
      setHelp(false);
      $('switchSetup').hidden = !appleMobile || byHand;
    }
    if (review) {
      $('lastStep').hidden = !setup;
      $('reviewTitle').textContent = retrying ? 'Check your shortcut' :
        log ? 'Log Mindful Minutes' : 'Log Meditation is set up';
      $('delivery').textContent = retrying
        ? 'Check that your shortcut is named Log Meditation and can write Mindful Minutes. Run it again only if the entry is missing.'
        : log ? 'Log Meditation receives only the two times above. When Shortcuts asks, allow it to write Mindful Minutes.'
        : 'After meditating, pause and tap '+(quick.checked ? 'Log to Health' : 'Apple Health')+'. The first time you run the shortcut, allow Shortcuts to add Mindful Minutes.';
      $('localHint').hidden = !!log || retrying;
      $('localHint').textContent = read('shortcutSetup') === state
        ? 'Setup is remembered in this browser.'
        : 'Storage is unavailable. You may need to confirm setup again next time.';
      $('send').hidden = !configured() || !log;
      $('readyDone').hidden = !!log;
      $('editShortcut').hidden = !retrying;
    }
    if (view === 'confirmedStep') {
      $('confirmText').textContent = log ? 'You meditated longer after this entry. You can log the extra '+duration(log.seconds)+' separately.' :
        'If you resume this session, only the extra time will be offered next time.';
      $('remainingLog').hidden = !log;
      $('finish').className = log ? 'plain' : 'primary';
    }
    dialog.scrollTop = 0;
    if (dialog.open) $('healthTitle').focus({preventScroll:true});
    remember();
  }

  function go(next) { display(next); }
  function start(next) {
    history = [];
    retrying = setup = byHand = false;
    instructions.hidden = true;
    copy.textContent = 'Copy setup instructions';
    $('privacy').hidden = true;
    display(next,false);
    if (!dialog.open) open();
  }
  function initial() {
    const session = getSession();
    if (session.pendingLog && configured()) return 'verifyStep';
    if (session.logged && !session.health()) return 'confirmedStep';
    return configured() ? 'reviewStep' : 'healthIntro';
  }
  function launch() {
    const session = getSession(), log = session.health();
    if (!configured() || !log || (view === 'verifyStep' && dialog.open)) return;
    session.pendingLog = {seconds:log.seconds,end:log.end};
    checkpoint();
    update(true);
    // A URL launch has no HealthKit receipt. Ask before allowing any retry.
    history = [];
    display('verifyStep',false);
    if (!dialog.open) open();
    watchHandoff();
    try { window.location.assign(log.url) }
    catch {
      clearAttempt();
      $('logHelp').hidden = false;
    }
  }
  function confirm(shortcut) {
    const session = getSession(), log = session.health();
    if (!log) return;
    session.logged += log.seconds;
    session.pendingLog = null;
    if (shortcut && configured()) {
      state = 'verified';
      save('shortcutSetup',state);
    }
    checkpoint();
    update(true);
    history = [];
    display('confirmedStep',false);
  }

  button.onclick = () => direct() ? launch() : start(initial());
  function back() {
    const previous = history.pop();
    if (previous === 'healthIntro') setup = false;
    display(previous || initial(),false);
  }
  $('healthBack').onclick = back;
  $('configureAgain').onclick = () => {
    state = 'unset';
    quick.checked = false;
    save('shortcutSetup',state);
    save('quickLog','off');
    update(true);
    start('healthIntro');
  };
  $('enterManually').onclick = () => go('manualStep');
  $('buildManually').onclick = $('switchSetup').onclick = $('viewSteps').onclick = () => {
    byHand = true;
    go('buildStep');
  };
  function offerSelection() {
    instructions.hidden = false;
    instructions.focus();
    instructions.select();
    $('privacy').hidden = false;
    copy.textContent = 'I copied the instructions';
  }
  copy.onclick = async () => {
    if (instructions.hidden) {
      try {
        await navigator.clipboard.writeText(instructions.value);
      } catch {
        if (view === 'healthIntro' && dialog.open) offerSelection();
        return;
      }
    }
    if (view === 'healthIntro' && dialog.open) {
      byHand = false;
      go('buildStep');
    }
  };
  $('copyAgain').onclick = async () => {
    try {
      await navigator.clipboard.writeText(instructions.value);
      if (view !== 'buildStep' || !dialog.open) return;
      clearTimeout(copyTimer);
      $('copyStatus').textContent = 'Setup instructions';
      $('copyAgain').textContent = 'Copied';
      copyTimer = setTimeout(() => { $('copyAgain').textContent = 'Copy again' },1800);
    } catch {
      if (view !== 'buildStep' || !dialog.open) return;
      back();
      offerSelection();
    }
  };
  $('createShortcut').onclick = $('openEditor').onclick = watchHandoff;
  $('returnHelp').onclick = () => {
    clearTimeout(helpTimer);
    setHelp($('openHelp').hidden);
  };
  $('already').onclick = $('created').onclick = () => {
    if (!appleMobile) return;
    state = 'saved';
    save('shortcutSetup',state);
    setup = view === 'buildStep';
    retrying = false;
    history = [];
    display(initial(),false);
  };
  $('retry').onclick = () => {
    retrying = true;
    setup = false;
    go('reviewStep');
  };
  $('send').onclick = launch;
  $('confirmLog').onclick = () => confirm(true);
  $('manualConfirm').onclick = () => confirm(false);
  $('remainingLog').onclick = () => start(initial());
  quick.onchange = () => {
    if (state !== 'verified') return;
    save('quickLog',quick.checked ? 'on' : 'off');
    update(true);
    if (view === 'reviewStep') display(view,false);
  };
  dialog.addEventListener('close',() => {
    clearAttempt();
    forget();
  });
  return {
    update, reset:forget,
    restore() {
      if (getSession().mode === 'running') return forget();
      let saved;
      try { saved = JSON.parse(sessionStorage.getItem(resumeKey)) } catch {}
      if (!saved || !steps.includes(saved.view)) return;
      if (saved.view === 'manualStep') {
        history = [initial()];
        display('manualStep',false);
        open();
        return;
      }
      if (saved.view !== 'buildStep' || configured()) return start(initial());
      byHand = !appleMobile || !!saved.byHand;
      history = [initial()];
      display(saved.view,false);
      // The clipboard may have changed while this tab was discarded.
      if (!byHand) $('copyStatus').textContent = 'Setup instructions';
      open();
    }
  };
}
