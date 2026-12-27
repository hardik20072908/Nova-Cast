// Nova Cast Desktop App Logic

const root = document.documentElement;
const btnLaunch = document.getElementById('btnLaunch');
const btnStop = document.getElementById('btnStop');
const btnFixPoco = document.getElementById('btnFixPoco');
const connectionStatus = document.getElementById('connectionStatus');
const statusText = document.getElementById('statusText');
const deviceSelect = document.getElementById('deviceSelect');
const pocoBadge = document.getElementById('pocoBadge');
const voiceModeToggle = document.getElementById('voiceModeToggle');
const fpsSelect = document.getElementById('fpsSelect');
const bitrateSelect = document.getElementById('bitrateSelect');
const audioSourceSelect = document.getElementById('audioSourceSelect');
const consoleLog = document.getElementById('consoleLog');
const latestStatusLine = document.getElementById('latestStatusLine');
const audioEnabledToggle = document.getElementById('audioEnabledToggle');
const presetCards = document.querySelectorAll('.preset-card');

const themeToggleBtn = document.getElementById('themeToggleBtn');
const themeLabel = document.getElementById('themeLabel');
const themePill = document.getElementById('themePill');

const tabUsb = document.getElementById('tabUsb');
const tabWifi = document.getElementById('tabWifi');
const panelUsb = document.getElementById('panelUsb');
const panelWifi = document.getElementById('panelWifi');

const btnWirelessAuto = document.getElementById('btnWirelessAuto');
const btnWirelessConnect = document.getElementById('btnWirelessConnect');
const btnWirelessDisconnect = document.getElementById('btnWirelessDisconnect');
const btnWirelessPair = document.getElementById('btnWirelessPair');
const btnWirelessHeal = document.getElementById('btnWirelessHeal');
const nearbyWifiList = document.getElementById('nearbyWifiList');
const pairDetails = document.getElementById('pairDetails');
const wirelessEndpoint = document.getElementById('wirelessEndpoint');
const pairEndpoint = document.getElementById('pairEndpoint');
const pairCode = document.getElementById('pairCode');

const summaryDisplay = document.getElementById('summaryDisplay');
const summaryAudio = document.getElementById('summaryAudio');
const modal = document.getElementById('wirelessGuideModal');

function log(message, color = '', plainText = '') {
  const line = document.createElement('div');
  const time = document.createElement('span');
  time.style.opacity = '0.6';
  time.textContent = `[${new Date().toLocaleTimeString()}] `;
  const msg = document.createElement('span');
  if (color) msg.style.color = color;
  msg.textContent = message;
  line.appendChild(time);
  line.appendChild(msg);
  consoleLog.appendChild(line);
  consoleLog.scrollTop = consoleLog.scrollHeight;
  if (latestStatusLine) {
    latestStatusLine.textContent = plainText || message;
  }
}

function setTheme(theme) {
  root.setAttribute('data-theme', theme);
  localStorage.setItem('novacast-theme', theme);
  themeLabel.textContent = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
  themePill.textContent = theme.toUpperCase();
}

const savedTheme = localStorage.getItem('novacast-theme');
setTheme(savedTheme === 'light' ? 'light' : 'dark');

themeToggleBtn.addEventListener('click', () => {
  setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

function setConnectionTab(mode) {
  const isWifi = mode === 'wifi';
  tabUsb.classList.toggle('active', !isWifi);
  tabWifi.classList.toggle('active', isWifi);
  tabUsb.setAttribute('aria-selected', String(!isWifi));
  tabWifi.setAttribute('aria-selected', String(isWifi));
  panelUsb.classList.toggle('hidden', isWifi);
  panelWifi.classList.toggle('hidden', !isWifi);
  if (isWifi) refreshNearbyWifi();
}

tabUsb.addEventListener('click', () => setConnectionTab('usb'));
tabWifi.addEventListener('click', () => setConnectionTab('wifi'));

const openModal = () => modal.classList.remove('hidden');
const closeModal = () => modal.classList.add('hidden');

document.getElementById('btnHelpWireless').addEventListener('click', openModal);
document.getElementById('btnHelpWirelessInline').addEventListener('click', openModal);
document.getElementById('navOpenGuide').addEventListener('click', openModal);
document.getElementById('closeGuideBtn').addEventListener('click', closeModal);
document.getElementById('doneGuideBtn').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

document.getElementById('navAudioFix').addEventListener('click', () => btnFixPoco.click());

function updateSummary() {
  const bitrateLabel = bitrateSelect.value.replace('K', ' kbps').replace('M', ' Mbps');
  summaryDisplay.textContent = `${fpsSelect.value} FPS · ${bitrateLabel}`;

  const soundOn = audioEnabledToggle.checked;
  voiceModeToggle.disabled = !soundOn;
  audioSourceSelect.disabled = !soundOn;

  if (!soundOn) {
    summaryAudio.textContent = 'Audio Off (Screen Only)';
  } else if (audioSourceSelect.value === 'hyperos-gaming') {
    summaryAudio.textContent = 'Game + Teammate + Mic';
  } else if (audioSourceSelect.value === 'mic-forward') {
    summaryAudio.textContent = 'Microphone Only';
  } else {
    summaryAudio.textContent = 'Standard Output';
  }
}

audioEnabledToggle.addEventListener('change', () => {
  log(audioEnabledToggle.checked ? 'Sound forwarding ON.' : 'Sound forwarding OFF (screen-only mode).');
  updateSummary();
  if (!btnStop.classList.contains('hidden')) {
    launchMirroring();
  }
});

presetCards.forEach(card => {
  card.addEventListener('click', () => {
    presetCards.forEach(c => c.classList.remove('active'));
    card.classList.add('active');

    const preset = card.dataset.preset;
    if (preset === 'esports') {
      fpsSelect.value = '120';
      bitrateSelect.value = '16M';
      audioSourceSelect.value = 'hyperos-gaming';
      voiceModeToggle.checked = true;
      log('Activated profile: Esports Gaming (120 FPS, 16 Mbps)');
    } else if (preset === 'wireless') {
      fpsSelect.value = '90';
      bitrateSelect.value = '8M';
      audioSourceSelect.value = 'hyperos-gaming';
      voiceModeToggle.checked = true;
      log('Activated profile: Wireless Smooth (90 FPS, 8 Mbps)');
    } else if (preset === 'lowdata') {
      fpsSelect.value = '60';
      bitrateSelect.value = '6K';
      audioSourceSelect.value = 'hyperos-gaming';
      voiceModeToggle.checked = true;
      log('Activated profile: Ultra Low Data (60 FPS, 6 kbps Minimum)');
    }
    updateSummary();
  });
});

voiceModeToggle.addEventListener('change', (e) => {
  if (e.target.checked) {
    audioSourceSelect.value = 'hyperos-gaming';
    log('HyperOS Gaming Voice Mode enabled (dual playback + voice comms)');
  } else {
    audioSourceSelect.value = 'standard';
    log('HyperOS Gaming Voice Mode disabled (standard output)');
  }
  updateSummary();
});

[fpsSelect, bitrateSelect, audioSourceSelect].forEach(el => {
  el.addEventListener('change', () => {
    voiceModeToggle.checked = (audioSourceSelect.value === 'hyperos-gaming');
    updateSummary();
  });
});

function syncDeviceUI() {
  const selectedOpt = deviceSelect.selectedOptions[0];
  const isWireless = Boolean(selectedOpt && selectedOpt.dataset.wireless === '1');
  btnWirelessDisconnect.classList.toggle('hidden', !isWireless);
  const devName = selectedOpt?.dataset.name;
  if (devName) {
    pocoBadge.textContent = `${devName} Connected`;
    pocoBadge.classList.remove('hidden');
  } else {
    pocoBadge.classList.add('hidden');
  }
}

async function refreshStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();

    if (data.devices && data.devices.length > 0) {
      connectionStatus.className = 'status-pill status-online';
      const first = data.devices[0];
      statusText.textContent = `${data.devices.length} Connected · ${first.isWireless ? 'Wi-Fi' : 'USB'}`;

      const previousSerial = deviceSelect.value;
      deviceSelect.innerHTML = '';
      data.devices.forEach(dev => {
        const opt = document.createElement('option');
        opt.value = dev.serial;
        const transport = dev.isWireless ? 'Wi-Fi' : 'USB';
        const displayName = dev.name || dev.model;
        opt.textContent = `[${transport}] ${displayName} (${dev.serial})`;
        opt.dataset.wireless = dev.isWireless ? '1' : '0';
        opt.dataset.name = displayName;
        deviceSelect.appendChild(opt);
      });

      if (previousSerial && data.devices.some(d => d.serial === previousSerial)) {
        deviceSelect.value = previousSerial;
      }
      syncDeviceUI();
    } else {
      connectionStatus.className = 'status-pill status-offline';
      statusText.textContent = 'No Device Connected';
      deviceSelect.innerHTML = '<option value="">Plug USB or connect Wi-Fi</option>';
      pocoBadge.classList.add('hidden');
      btnWirelessDisconnect.classList.add('hidden');
    }

    btnLaunch.classList.toggle('hidden', Boolean(data.running));
    btnStop.classList.toggle('hidden', !data.running);
  } catch {
    connectionStatus.className = 'status-pill status-offline';
    statusText.textContent = 'App Backend Offline';
  }
}

deviceSelect.addEventListener('change', syncDeviceUI);

btnFixPoco.addEventListener('click', async () => {
  const serial = deviceSelect.value;
  log('Applying Poco X6 Pro HyperOS audio permissions...');
  try {
    const res = await fetch('/api/fix-poco', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serial })
    });
    const result = await res.json();
    if (result.success) {
      log('Audio permissions granted on Poco X6 Pro.', '#22C55E');
    } else {
      log('ADB notice: ensure USB Debugging (Security settings) is enabled.', '#F59E0B');
    }
  } catch (err) {
    log(`Error applying fix: ${err.message}`, '#EF4444');
  }
});

async function launchMirroring() {
  const serial = deviceSelect.value;
  const fps = parseInt(fpsSelect.value, 10);
  const bitrate = bitrateSelect.value;
  const mode = audioSourceSelect.value;
  const audioEnabled = audioEnabledToggle.checked;

  log(`Starting Nova Cast (${fps} FPS, ${bitrate}, ${audioEnabled ? mode : 'no-audio'})...`);
  try {
    const res = await fetch('/api/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serial, fps, bitrate, mode, audioEnabled })
    });
    const result = await res.json();
    if (result.success) {
      log(
        audioEnabled ? 'Mirroring active — screen + audio streaming.' : 'Mirroring active — screen-only (sound OFF).',
        '#22C55E',
        audioEnabled ? 'Mirroring active.' : 'Mirroring active (sound OFF).'
      );
      btnLaunch.classList.add('hidden');
      btnStop.classList.remove('hidden');
    } else {
      log(`Launch failed: ${result.error || result.message}`, '#EF4444', 'Launch failed.');
      await refreshStatus();
    }
  } catch (err) {
    log(`Launch error: ${err.message}`, '#EF4444', `Launch error: ${err.message}`);
    await refreshStatus();
  }
}

btnLaunch.addEventListener('click', launchMirroring);

btnStop.addEventListener('click', async () => {
  try {
    await fetch('/api/stop', { method: 'POST' });
    log('Mirroring stopped.');
    btnLaunch.classList.remove('hidden');
    btnStop.classList.add('hidden');
  } catch (err) {
    log(`Stop error: ${err.message}`);
  }
});

async function postWireless(path, payload, pendingMsg) {
  log(pendingMsg);
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

btnWirelessAuto.addEventListener('click', async () => {
  try {
    const result = await postWireless('/api/wireless/connect', { serial: deviceSelect.value }, 'Enabling Wi-Fi mode (TCP/IP 5555)...');
    if (result.success) {
      wirelessEndpoint.value = result.endpoint;
      setConnectionTab('wifi');
      log(`Connected at ${result.endpoint}. You can unplug USB now.`, '#22C55E', `Wi-Fi connected: ${result.endpoint}`);
      await refreshStatus();
      deviceSelect.value = result.endpoint;
      syncDeviceUI();
    } else {
      log(`Wireless setup failed: ${result.error || result.output}`, '#EF4444', 'Wireless setup failed.');
    }
  } catch (err) {
    log(`Wireless error: ${err.message}`, '#EF4444');
  }
});

btnWirelessConnect.addEventListener('click', async () => {
  const endpoint = wirelessEndpoint.value.trim();
  if (!endpoint) {
    log('Enter Phone IP:Port first (e.g. 192.168.1.42:5555).', '#F59E0B');
    return;
  }
  try {
    const result = await postWireless('/api/wireless/connect', { endpoint }, `Connecting to ${endpoint}...`);
    if (result.success) {
      log(`Connected wirelessly to ${result.endpoint}.`, '#22C55E', `Wi-Fi connected: ${result.endpoint}`);
      await refreshStatus();
      deviceSelect.value = result.endpoint;
      syncDeviceUI();
    } else {
      log(`Connection failed: ${result.error || result.output}`, '#EF4444', 'Connection failed.');
    }
  } catch (err) {
    log(`Connection error: ${err.message}`, '#EF4444');
  }
});

btnWirelessPair.addEventListener('click', async () => {
  const endpoint = pairEndpoint.value.trim();
  const code = pairCode.value.trim();
  if (!endpoint || !code) {
    log('Enter both Pairing IP:Port and 6-digit code.', '#F59E0B');
    return;
  }
  try {
    const result = await postWireless('/api/wireless/pair', { endpoint, code }, `Pairing with ${endpoint}...`);
    if (result.success) {
      log('Paired! Enter main IP:Port above and click Connect.', '#22C55E', 'Paired successfully.');
    } else {
      log(`Pairing failed: ${result.error || result.output}`, '#EF4444', 'Pairing failed.');
    }
  } catch (err) {
    log(`Pairing error: ${err.message}`, '#EF4444');
  }
});

btnWirelessDisconnect.addEventListener('click', async () => {
  const endpoint = deviceSelect.value;
  if (!endpoint) return;
  try {
    await postWireless('/api/wireless/disconnect', { endpoint }, `Disconnecting ${endpoint}...`);
    log(`Disconnected ${endpoint}.`, '', `Disconnected ${endpoint}`);
    await refreshStatus();
  } catch (err) {
    log(`Disconnect error: ${err.message}`, '#EF4444');
  }
});

async function refreshNearbyWifi() {
  if (!nearbyWifiList || panelWifi.classList.contains('hidden')) return;
  try {
    const res = await fetch('/api/wireless/discover');
    const data = await res.json();
    const list = data.devices || [];
    nearbyWifiList.innerHTML = '';
    if (list.length === 0) {
      nearbyWifiList.textContent = 'No phone advertising Wireless Debugging on this Wi-Fi.';
      return;
    }
    list.forEach(dev => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border:1px solid var(--border);border-radius:10px;background:var(--bg-input);';
      const label = document.createElement('span');
      label.className = 'mono';
      label.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
      label.textContent = dev.endpoint;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = dev.needsPair ? 'btn btn-soft btn-sm' : 'btn btn-primary btn-sm';
      btn.style.cssText = 'padding:3px 8px;font-size:0.7rem;flex-shrink:0;';
      if (dev.connected) {
        btn.textContent = 'Mirror';
        btn.addEventListener('click', async () => {
          await refreshStatus();
          deviceSelect.value = dev.endpoint;
          syncDeviceUI();
          launchMirroring();
        });
      } else if (dev.needsPair) {
        btn.textContent = 'Pair';
        btn.addEventListener('click', () => {
          pairEndpoint.value = dev.endpoint;
          pairDetails.open = true;
          pairCode.focus();
          log(`Enter the 6-digit code shown on phone for ${dev.endpoint}.`, '#F59E0B');
        });
      } else {
        btn.textContent = 'Connect & Mirror';
        btn.addEventListener('click', async () => {
          wirelessEndpoint.value = dev.endpoint;
          const result = await postWireless('/api/wireless/connect', { endpoint: dev.endpoint }, `Connecting to ${dev.endpoint}...`);
          if (result.success) {
            log(`Connected to ${result.endpoint}. Starting mirror...`, '#22C55E');
            await refreshStatus();
            deviceSelect.value = result.endpoint;
            syncDeviceUI();
            launchMirroring();
          } else {
            log(`Connect failed (first time? Pair once via code): ${result.error || result.output}`, '#EF4444');
          }
        });
      }
      row.appendChild(label);
      row.appendChild(btn);
      nearbyWifiList.appendChild(row);
    });
  } catch {
    nearbyWifiList.textContent = 'Discovery unavailable.';
  }
}

btnWirelessHeal.addEventListener('click', async () => {
  try {
    const result = await postWireless('/api/wireless/heal', {}, 'Auto-healing ADB wireless service...');
    log(result.message || 'ADB healed.', result.success ? '#22C55E' : '#EF4444');
    await refreshStatus();
    await refreshNearbyWifi();
  } catch (err) {
    log(`Auto-heal error: ${err.message}`, '#EF4444');
  }
});

updateSummary();
refreshStatus();
setInterval(() => {
  refreshStatus();
  refreshNearbyWifi();
}, 3000);
