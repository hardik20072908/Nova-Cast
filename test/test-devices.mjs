import { getAdbDevices } from '../ui/server.mjs';

const devices = getAdbDevices();
console.log('Detected devices:', JSON.stringify(devices, null, 2));
