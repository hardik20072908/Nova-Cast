// Nova Cast Control Center Frontend Logic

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
const presetCards = document.querySelectorAll('.preset-card');
const btnWirelessAuto = document.getElementById('btnWirelessAuto');
const btnWirelessConnect = document.getElementById('btnWirelessConnect');
const btnWirelessDisconnect = document.getElementById('btnWirelessDisconnect');
const btnWirelessPair = document.getElementById('btnWirelessPair');
const wirelessEndpoint = document.getElementById('wirelessEndpoint');
const pairEndpoint = document.getElementById('pairEndpoint');
const pairCode = document.getElementById('pairCode');

function log(message) {
  const line = document.createElement('div');
  const time = new Date().toLocaleTimeString();
  line.innerHTML = `<span style="color: #64748B;">[${time}]</span> ${message}`;
  consoleLog.appendChild(line);
  consoleLog.scrollTop = consoleLog.scrollHeight;
}

// Preset management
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
      log('Activated preset: 120Hz Esports Gaming (Optimized for Poco X6 Pro)');
    } else if (preset === 'balanced') {
      fpsSelect.value = '60';
      bitrateSelect.value = '12M';
      audioSourceSelect.value = 'standard';
      voiceModeToggle.checked = false;
      log('Activated preset: 60Hz Balanced');
    } else if (preset === 'ultra') {
      fpsSelect.value = '60';
      bitrateSelect.value = '24M';
      audioSourceSelect.value = 'hyperos-gaming';
      voiceModeToggle.checked = true;
      log('Activated preset: Ultra Quality Stream');
    }
  });
});

voiceModeToggle.addEventListener('change', (e) => {
  if (e.target.checked) {
    audioSourceSelect.value = 'hyperos-gaming';
    log('HyperOS Gaming Voice Mode ENABLED: Dual playback + voice comms enabled');
  } else {
    audioSourceSelect.value = 'standard';
    log('HyperOS Gaming Voice Mode DISABLED: Reverted to standard output');
  }
});

audioSourceSelect.addEventListener('change', (e) => {
  voiceModeToggle.checked = (e.target.value === 'hyperos-gaming');
});

async function refreshStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();

    if (data.devices && data.devices.length > 0) {
      connectionStatus.className = 'status-badge status-online';
      statusText.textContent = `${data.devices.length} Device Connected`;

      const previousSerial = deviceSelect.value;
      deviceSelect.innerHTML = '';
      data.devices.forEach(dev => {
        const opt = document.createElement('option');
        opt.value = dev.serial;
        const transport = dev.isWireless ? 'Wi-Fi' : 'USB';
        opt.textContent = `[${transport}] ${dev.model} (${dev.serial})${dev.isPoco ? ' - Poco X6 Pro' : ''}`;
        opt.dataset.wireless = dev.isWireless ? '1' : '0';
        deviceSelect.appendChild(opt);
      });

      if (previousSerial && data.devices.some(d => d.serial === previousSerial)) {
        deviceSelect.value = previousSerial;
      }

      const selectedOpt = deviceSelect.selectedOptions[0];
      btnWirelessDisconnect.style.display = (selectedOpt && selectedOpt.dataset.wireless === '1') ? 'inline-flex' : 'none';

      if (data.detectedPoco) {
        pocoBadge.style.display = 'block';
      } else {
        pocoBadge.style.display = 'none';
      }
    } else {
      connectionStatus.className = 'status-badge status-offline';
      statusText.textContent = 'No Device Detected (Plug via USB)';
      deviceSelect.innerHTML = '<option value="">No device found</option>';
      pocoBadge.style.display = 'none';
      btnWirelessDisconnect.style.display = 'none';
    }

    if (data.running) {
      btnLaunch.style.display = 'none';
      btnStop.style.display = 'inline-flex';
    } else {
      btnLaunch.style.display = 'inline-flex';
      btnStop.style.display = 'none';
    }
  } catch (err) {
    connectionStatus.className = 'status-badge status-offline';
    statusText.textContent = 'Server Offline';
  }
}

btnFixPoco.addEventListener('click', async () => {
  const serial = deviceSelect.value;
  log(`Applying Poco X6 Pro HyperOS audio permission patch...`);
  try {
    const res = await fetch('/api/fix-poco', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serial })
    });
    const result = await res.json();
    if (result.success) {
      log(`<span style="color: #10B981;">✓ Audio permissions successfully granted on Poco X6 Pro!</span>`);
    } else {
      log(`<span style="color: #F59E0B;">⚠ ADB returned notices. Please ensure USB Debugging (Security settings) is enabled.</span>`);
    }
    if (result.results) {
      result.results.forEach(r => {
        log(`- ${r.cmd}: ${r.success ? 'OK' : (r.error || 'skipped')}`);
      });
    }
  } catch (err) {
    log(`<span style="color: #F43F5E;">Error applying fix: ${err.message}</span>`);
  }
});

btnLaunch.addEventListener('click', async () => {
  const serial = deviceSelect.value;
  const fps = parseInt(fpsSelect.value, 10);
  const bitrate = bitrateSelect.value;
  const mode = audioSourceSelect.value;

  log(`Launching Nova Cast (FPS: ${fps}, Bitrate: ${bitrate}, Audio: ${mode})...`);
  try {
    const res = await fetch('/api/launch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serial, fps, bitrate, mode })
    });
    const result = await res.json();
    if (result.success) {
      log(`<span style="color: #10B981;">✓ Nova Cast screen & audio mirroring active!</span>`);
      btnLaunch.style.display = 'none';
      btnStop.style.display = 'inline-flex';
    } else {
      log(`<span style="color: #F43F5E;">Failed to launch: ${result.error || result.message}</span>`);
    }
  } catch (err) {
    log(`<span style="color: #F43F5E;">Error launching: ${err.message}</span>`);
  }
});

btnStop.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/stop', { method: 'POST' });
    const result = await res.json();
    log(`[Nova Cast] Mirroring stopped.`);
    btnLaunch.style.display = 'inline-flex';
    btnStop.style.display = 'none';
  } catch (err) {
    log(`Error stopping: ${err.message}`);
  }
});

deviceSelect.addEventListener('change', () => {
  const selectedOpt = deviceSelect.selectedOptions[0];
  btnWirelessDisconnect.style.display = (selectedOpt && selectedOpt.dataset.wireless === '1') ? 'inline-flex' : 'none';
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
    const result = await postWireless('/api/wireless/connect', { serial: deviceSelect.value }, 'Switching USB device to Wi-Fi (TCP/IP 5555)...');
    if (result.success) {
      wirelessEndpoint.value = result.endpoint;
      log(`<span style="color: #10B981;">✓ Wireless Cast connected at ${result.endpoint}! You can now unplug the USB cable.</span>`);
      await refreshStatus();
      deviceSelect.value = result.endpoint;
    } else {
      log(`<span style="color: #F43F5E;">Wireless setup failed: ${result.error || result.output}</span>`);
    }
  } catch (err) {
    log(`<span style="color: #F43F5E;">Wireless error: ${err.message}</span>`);
  }
});

btnWirelessConnect.addEventListener('click', async () => {
  const endpoint = wirelessEndpoint.value.trim();
  if (!endpoint) {
    log(`<span style="color: #F59E0B;">Enter phone IP:Port first (e.g. 192.168.1.42:5555).</span>`);
    return;
  }
  try {
    const result = await postWireless('/api/wireless/connect', { endpoint }, `Connecting wirelessly to ${endpoint}...`);
    if (result.success) {
      log(`<span style="color: #10B981;">✓ Connected wirelessly to ${result.endpoint}! Click Start Nova Cast.</span>`);
      await refreshStatus();
      deviceSelect.value = result.endpoint;
    } else {
      log(`<span style="color: #F43F5E;">Connection failed: ${result.error || result.output}</span>`);
    }
  } catch (err) {
    log(`<span style="color: #F43F5E;">Connection error: ${err.message}</span>`);
  }
});

btnWirelessPair.addEventListener('click', async () => {
  const endpoint = pairEndpoint.value.trim();
  const code = pairCode.value.trim();
  if (!endpoint || !code) {
    log(`<span style="color: #F59E0B;">Enter both Pairing IP:Port and 6-digit code.</span>`);
    return;
  }
  try {
    const result = await postWireless('/api/wireless/pair', { endpoint, code }, `Pairing with ${endpoint}...`);
    if (result.success) {
      log(`<span style="color: #10B981;">✓ Paired! Now enter the Wireless Debugging main IP:Port above and click Connect.</span>`);
    } else {
      log(`<span style="color: #F43F5E;">Pairing failed: ${result.error || result.output}</span>`);
    }
  } catch (err) {
    log(`<span style="color: #F43F5E;">Pairing error: ${err.message}</span>`);
  }
});

btnWirelessDisconnect.addEventListener('click', async () => {
  const endpoint = deviceSelect.value;
  if (!endpoint) return;
  try {
    await postWireless('/api/wireless/disconnect', { endpoint }, `Disconnecting ${endpoint}...`);
    log(`Disconnected ${endpoint}.`);
    await refreshStatus();
  } catch (err) {
    log(`<span style="color: #F43F5E;">Disconnect error: ${err.message}</span>`);
  }
});

// Periodic polling
refreshStatus();
setInterval(refreshStatus, 3000);
