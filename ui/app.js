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

      deviceSelect.innerHTML = '';
      data.devices.forEach(dev => {
        const opt = document.createElement('option');
        opt.value = dev.serial;
        opt.textContent = `${dev.model} (${dev.serial})${dev.isPoco ? ' - Poco X6 Pro' : ''}`;
        deviceSelect.appendChild(opt);
      });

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

// Periodic polling
refreshStatus();
setInterval(refreshStatus, 3000);
