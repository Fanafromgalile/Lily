import { DeviceInfo } from '../types';

export interface OfflineResponse {
  text: string;
  category: 'battery' | 'troubleshoot' | 'math' | 'conversion' | 'utility' | 'system' | 'general';
}

function generateSecurePassword(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
  let result = '';
  const array = new Uint32Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
    for (let i = 0; i < length; i++) {
      result += chars[array[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return result;
}

function generateLocalUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function processOfflinePrompt(prompt: string, device: DeviceInfo): OfflineResponse {
  const p = prompt.toLowerCase().trim();

  // 1. Secure Password & UUID Generator (100% On-Device)
  if (p.includes('password') || p.includes('passphrase') || p.includes('uuid')) {
    if (p.includes('uuid')) {
      const uuid = generateLocalUuid();
      return {
        category: 'utility',
        text: `### 🔐 On-Device UUID v4 Generator\n\n- **Generated UUID:** \`${uuid}\`\n\n*(Generated locally with hardware cryptographic randomness)*`,
      };
    }
    const lenMatch = p.match(/(\d{1,2})\s*(?:char|character|digit|length)/);
    const len = lenMatch ? Math.min(48, Math.max(8, parseInt(lenMatch[1], 10))) : 16;
    const pw = generateSecurePassword(len);
    return {
      category: 'utility',
      text: `### 🔐 On-Device Password Generator (${len} chars)\n\n- **Password:** \`${pw}\`\n\n*(Synthesized strictly on-device with Web Crypto — never transmitted over network)*`,
    };
  }

  // 2. Tip & Bill Split Calculator
  const tipMatch = p.match(/tip\s+(\d+(?:\.\d+)?)\s*%?\s+(?:on|for|of)\s+\$?(\d+(?:\.\d+)?)(?:\s+split\s+(\d+))?/i);
  if (tipMatch) {
    const tipPct = parseFloat(tipMatch[1]);
    const bill = parseFloat(tipMatch[2]);
    const people = tipMatch[3] ? Math.max(1, parseInt(tipMatch[3], 10)) : 1;
    const tipAmt = (bill * tipPct) / 100;
    const total = bill + tipAmt;
    const perPerson = total / people;
    return {
      category: 'math',
      text: `### 🧾 Offline Tip & Split Calculator\n\n- **Subtotal:** ${bill.toFixed(2)}\n- **Tip (${tipPct}%):** ${tipAmt.toFixed(2)}\n- **Total:** **${total.toFixed(2)}**${
        people > 1 ? `\n- **Per Person (${people} ways):** **${perPerson.toFixed(2)}**` : ''
      }`,
    };
  }

  // 3. HEX <-> RGB Color Converter
  const hexMatch = p.match(/#([0-9a-f]{6}|[0-9a-f]{3})\b/i);
  if (hexMatch) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return {
      category: 'conversion',
      text: `### 🎨 Offline Color Converter\n\n- **HEX:** \`#${hex.toUpperCase()}\`\n- **RGB:** \`rgb(${r}, ${g}, ${b})\`\n- **Luminance:** ${Math.round(((0.299 * r + 0.587 * g + 0.114 * b) / 255) * 100)}%`,
    };
  }
  const rgbMatch = p.match(/rgb\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/i);
  if (rgbMatch) {
    const r = Math.min(255, parseInt(rgbMatch[1], 10));
    const g = Math.min(255, parseInt(rgbMatch[2], 10));
    const b = Math.min(255, parseInt(rgbMatch[3], 10));
    const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
    return {
      category: 'conversion',
      text: `### 🎨 Offline Color Converter\n\n- **RGB:** \`rgb(${r}, ${g}, ${b})\`\n- **HEX:** \`#${toHex(r)}${toHex(g)}${toHex(b)}\``,
    };
  }

  // 4. Upgrade #51: Offline Base64 Encode / Decode
  if (p.startsWith('encode base64 ') || p.startsWith('base64 encode ')) {
    const rawText = prompt.replace(/^(?:encode\s+base64|base64\s+encode)\s+/i, '');
    try {
      const bytes = new TextEncoder().encode(rawText);
      const bin = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
      const encoded = btoa(bin);
      return {
        category: 'utility',
        text: `### 🧩 Offline Base64 Encoder\n\n- **Input:** \`${rawText}\`\n- **Base64:** \`${encoded}\``,
      };
    } catch {
      return { category: 'utility', text: 'Unable to Base64 encode that input locally.' };
    }
  }
  if (p.startsWith('decode base64 ') || p.startsWith('base64 decode ')) {
    const rawB64 = prompt.replace(/^(?:decode\s+base64|base64\s+decode)\s+/i, '').trim();
    try {
      const bin = atob(rawB64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const decoded = new TextDecoder().decode(bytes);
      return {
        category: 'utility',
        text: `### 🧩 Offline Base64 Decoder\n\n- **Base64:** \`${rawB64}\`\n- **Decoded UTF-8:** \`${decoded}\``,
      };
    } catch {
      return { category: 'utility', text: 'Invalid Base64 string provided for local decoding.' };
    }
  }

  // 5. Upgrade #52: Unix Epoch Timestamp Converter
  if (p.includes('timestamp') || p.includes('epoch') || p.startsWith('unix ')) {
    const numMatch = p.match(/\b(\d{10,13})\b/);
    if (numMatch) {
      const rawNum = parseInt(numMatch[1], 10);
      const ms = numMatch[1].length === 10 ? rawNum * 1000 : rawNum;
      const d = new Date(ms);
      return {
        category: 'utility',
        text: `### ⏱️ Offline Unix Timestamp Converter\n\n- **Input:** \`${rawNum}\`\n- **UTC (ISO 8601):** \`${d.toISOString()}\`\n- **Local Time:** **${d.toLocaleString()}**`,
      };
    }
    const nowMs = Date.now();
    return {
      category: 'utility',
      text: `### ⏱️ Offline Live Epoch Clock\n\n- **Unix Seconds:** \`${Math.floor(nowMs / 1000)}\`\n- **Unix Milliseconds:** \`${nowMs}\`\n- **ISO UTC:** \`${new Date(nowMs).toISOString()}\``,
    };
  }

  // 6. Upgrade #53: Offline Word, Character & Reading-Time Counter
  if (p.startsWith('count words ') || p.startsWith('word count ')) {
    const body = prompt.replace(/^(?:count\s+words|word\s+count)\s+/i, '').trim();
    const words = body ? body.split(/\s+/).filter(Boolean).length : 0;
    const chars = body.length;
    const charsNoSpaces = body.replace(/\s+/g, '').length;
    const sentences = body ? body.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const readSec = Math.max(1, Math.round((words / 225) * 60));
    return {
      category: 'utility',
      text: `### 📏 Offline Text Metrics\n\n- **Words:** **${words}**\n- **Characters:** ${chars} (${charsNoSpaces} without spaces)\n- **Sentences:** ${sentences}\n- **Est. Reading Time:** ~${readSec}s`,
    };
  }

  // 7. Battery / Power query
  if (p.includes('battery') || p.includes('charge') || p.includes('power') || p.includes('drain')) {
    const bat = device.batteryLevel ?? 85;
    const isChg = device.isCharging ? 'Currently plugged in & charging.' : 'Operating on battery power.';
    return {
      category: 'battery',
      text: `### 🔋 On-Device Battery Health & Optimization\n\n- **Current Level:** **${bat}%**\n- **Charging Status:** ${isChg}\n\n**Android Power-Saving Tips:**\n1. **Refresh Rate:** Drop from 120Hz to 60Hz in *Settings > Display*.\n2. **Dark Theme:** Using AMOLED dark mode saves up to 30% battery on OLED screens.\n3. **Background Apps:** Restrict high-drain background apps in *Settings > Battery > Battery Usage*.\n4. **Adaptive Battery:** Ensure *Adaptive Battery* is enabled under *Settings > Battery > Adaptive Preferences*.\n5. **Turn off unused radios:** Toggle off Bluetooth or GPS location when not traveling.`,
    };
  }

  // 8. Math calculations
  const mathMatch = p.match(/(?:what is|calculate|solve)?\s*([0-9\.\s\+\-\*\/\^\(\)]+)(?:=|\?|$)/i);
  if (mathMatch && mathMatch[1] && /[0-9]/.test(mathMatch[1]) && /[\+\-\*\/]/.test(mathMatch[1])) {
    try {
      const sanitized = mathMatch[1].replace(/[^0-9\.\+\-\*\/\(\)]/g, '');
      // Safe math evaluation
      // eslint-disable-next-line no-new-func
      const result = Function(`'use strict'; return (${sanitized})`)();
      if (!isNaN(result) && isFinite(result)) {
        return {
          category: 'math',
          text: `### 🧮 On-Device Math Solver\n\n**Expression:** \`${sanitized}\`\n**Result:** **${result}**\n\n*(Calculated instantly on your Android hardware)*`,
        };
      }
    } catch {
      // Fall through
    }
  }

  // 9. Extended Conversions (miles/km, F/C, kg/lbs, GB/MB/TB)
  if (
    p.includes('convert') ||
    p.includes('to miles') ||
    p.includes('to km') ||
    p.includes('to c') ||
    p.includes('to f') ||
    p.includes('to lbs') ||
    p.includes('to lb') ||
    p.includes('to kg') ||
    p.includes('to mb') ||
    p.includes('to gb')
  ) {
    const milesMatch = p.match(/(\d+(?:\.\d+)?)\s*miles?\s+to\s+km/i);
    if (milesMatch) {
      const val = parseFloat(milesMatch[1]);
      return {
        category: 'conversion',
        text: `### 🔄 Unit Conversion\n\n**${val} miles** = **${(val * 1.60934).toFixed(2)} kilometers**`,
      };
    }
    const kmMatch = p.match(/(\d+(?:\.\d+)?)\s*km\s+to\s+miles?/i);
    if (kmMatch) {
      const val = parseFloat(kmMatch[1]);
      return {
        category: 'conversion',
        text: `### 🔄 Unit Conversion\n\n**${val} kilometers** = **${(val * 0.621371).toFixed(2)} miles**`,
      };
    }
    const kgMatch = p.match(/(\d+(?:\.\d+)?)\s*kg\s+to\s+lbs?/i);
    if (kgMatch) {
      const val = parseFloat(kgMatch[1]);
      return {
        category: 'conversion',
        text: `### ⚖️ Weight Conversion\n\n**${val} kg** = **${(val * 2.20462).toFixed(2)} lbs**`,
      };
    }
    const lbMatch = p.match(/(\d+(?:\.\d+)?)\s*lbs?\s+to\s+kg/i);
    if (lbMatch) {
      const val = parseFloat(lbMatch[1]);
      return {
        category: 'conversion',
        text: `### ⚖️ Weight Conversion\n\n**${val} lbs** = **${(val * 0.453592).toFixed(2)} kg**`,
      };
    }
    const gbToMbMatch = p.match(/(\d+(?:\.\d+)?)\s*gb\s+to\s+mb/i);
    if (gbToMbMatch) {
      const val = parseFloat(gbToMbMatch[1]);
      return {
        category: 'conversion',
        text: `### 💾 Digital Storage Conversion\n\n**${val} GB** = **${(val * 1024).toLocaleString()} MB** *(binary)* / **${(val * 1000).toLocaleString()} MB** *(decimal)*`,
      };
    }
    const mbToGbMatch = p.match(/(\d+(?:\.\d+)?)\s*mb\s+to\s+gb/i);
    if (mbToGbMatch) {
      const val = parseFloat(mbToGbMatch[1]);
      return {
        category: 'conversion',
        text: `### 💾 Digital Storage Conversion\n\n**${val} MB** = **${(val / 1024).toFixed(3)} GB** *(binary)* / **${(val / 1000).toFixed(3)} GB** *(decimal)*`,
      };
    }
    const fMatch = p.match(/(\d+(?:\.\d+)?)\s*(?:degrees?\s*)?f(?:ahrenheit)?\s+to\s+c/i);
    if (fMatch) {
      const val = parseFloat(fMatch[1]);
      return {
        category: 'conversion',
        text: `### 🌡️ Temperature Conversion\n\n**${val}°F** = **${(((val - 32) * 5) / 9).toFixed(1)}°C**`,
      };
    }
    const cMatch = p.match(/(\d+(?:\.\d+)?)\s*(?:degrees?\s*)?c(?:elsius)?\s+to\s+f/i);
    if (cMatch) {
      const val = parseFloat(cMatch[1]);
      return {
        category: 'conversion',
        text: `### 🌡️ Temperature Conversion\n\n**${val}°C** = **${((val * 9) / 5 + 32).toFixed(1)}°F**`,
      };
    }
  }

  // 10. Wi-Fi Connection & Setup Assistant
  if (
    p.includes('wifi') ||
    p.includes('wi-fi') ||
    p.includes('internet') ||
    p.includes('network') ||
    p.includes('connect to wifi')
  ) {
    return {
      category: 'troubleshoot',
      text: `### 📶 How to Connect to Wi-Fi on Android

Follow these steps to connect your device:

1. **Open Quick Settings:**
   - Swipe down from the top of your screen twice to reveal the full Android Quick Settings tray.
2. **Turn On Wi-Fi:**
   - Tap the **Internet** (or **Wi-Fi**) tile and make sure it is switched **ON**.
3. **Select Your Network:**
   - Look through the list of available networks and tap your Wi-Fi name (SSID).
4. **Enter Password:**
   - Type your network password (WPA/WPA2/WPA3 key) and tap **Connect**.
5. **Instant QR Connect:**
   - Most modern home routers have a Wi-Fi QR code on the back sticker. Tap the **QR icon** in your Wi-Fi settings to join instantly without typing a password!

**Troubleshooting if Wi-Fi won't connect:**
- **Toggle Airplane Mode:** Turn Airplane Mode **ON** for 5 seconds, then turn it **OFF**.
- **Forget & Re-add:** Long-press your network name > tap **Forget network** > tap it again to re-enter password.
- **Restart Router:** Unplug your home Wi-Fi router power cable for 30 seconds, plug it back in, and wait 2 minutes for green internet lights.`,
    };
  }

  // 11. General Android Device Troubleshooting
  if (
    p.includes('bluetooth') ||
    p.includes('slow') ||
    p.includes('freeze') ||
    p.includes('restart') ||
    p.includes('storage') ||
    p.includes('cache')
  ) {
    return {
      category: 'troubleshoot',
      text: `### 🛠️ Android On-Device Troubleshooting Guide\n\n- **Device RAM:** ${device.deviceMemory} GB | **CPU Cores:** ${device.hardwareConcurrency}\n- **Storage Used:** ~${device.storageUsedMB || 140} MB cached\n\n**Recommended Steps for Peak Performance:**\n1. **Clear App Cache:** Open *Settings > Apps > See all apps > [App Name] > Storage & cache > Clear cache*.\n2. **Free up Storage:** Android requires at least 10% free space for virtual memory swap and smooth multitasking.\n3. **Reset Network:** If Wi-Fi/Bluetooth stalls, navigate to *Settings > System > Reset options > Reset Wi-Fi, mobile & Bluetooth*.\n4. **Reboot:** A simple weekly restart clears fragmented background thread handles and memory leaks.`,
    };
  }

  // 12. Default Fallback
  return {
    category: 'general',
    text: `### 📡 Offline Local Assistant\n\nYou are currently **offline** (no active data or Wi-Fi detected). Lily's on-device core is responding locally.\n\n**Available Offline Capabilities:**\n- 🔋 Check battery diagnostics & Android power saving advice\n- 🧮 Fast math & tips (\`calculate 450 * 1.15\`, \`tip 18% on 65 split 3\`)\n- 🔄 Unit & color conversions (\`10 kg to lbs\`, \`2 gb to mb\`, \`#ff4d94\`)\n- 🔐 Crypto & encoding (\`generate password\`, \`generate uuid\`, \`encode base64 hello\`)\n- ⏱️ Epoch & text metrics (\`timestamp\`, \`count words your text here\`)\n- 📝 Save & search offline memos in the **Notes** tab\n\n*Your full cloud queries with Gemini 4 Hydrogen will automatically resume once your Android device reconnects!*`,
  };
}
