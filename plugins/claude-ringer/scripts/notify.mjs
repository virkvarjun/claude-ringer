#!/usr/bin/env node
// claude-ringer: cross-platform ring + desktop notification + spoken alert.
// Usage: node notify.mjs <done|input>
// Invoked by Claude Code Stop / Notification hooks. Runs async (in the
// background), so blocking calls here are fine — they never delay your turn.
//
// Customize via env vars:
//   CLAUDE_RINGER_SPEAK=0   disable the spoken announcement
//   CLAUDE_RINGER_SOUND=0   disable the chime
//   CLAUDE_RINGER_NOTIFY=0  disable the desktop banner

import { spawnSync } from "node:child_process";
import { platform } from "node:os";

const mode = process.argv[2] === "input" ? "input" : "done";
const isDone = mode === "done";

const title = isDone ? "Claude Code ✅" : "Claude Code 🔔";
const message = isDone ? "Finished responding" : "Needs your input";
const speak = isDone ? "Claude is done" : "Claude needs your input";

const wantSound = process.env.CLAUDE_RINGER_SOUND !== "0";
const wantNotify = process.env.CLAUDE_RINGER_NOTIFY !== "0";
const wantSpeak = process.env.CLAUDE_RINGER_SPEAK !== "0";

const os = platform();

function has(cmd) {
  const finder = os === "win32" ? "where" : "which";
  return spawnSync(finder, [cmd], { stdio: "ignore" }).status === 0;
}

function run(cmd, args) {
  try {
    spawnSync(cmd, args, { stdio: "ignore" });
  } catch {
    /* tool missing or failed — degrade silently */
  }
}

function bell() {
  try {
    process.stdout.write("");
  } catch {
    /* no tty */
  }
}

if (os === "darwin") {
  const sound = isDone ? "Glass" : "Ping";
  const file = `/System/Library/Sounds/${sound}.aiff`;
  if (wantSound && has("afplay")) {
    const reps = isDone ? 3 : 1; // triple chime when done = "ringtone" feel
    for (let i = 0; i < reps; i++) run("afplay", [file]);
  } else if (wantSound) {
    bell();
  }
  if (wantNotify) {
    if (has("terminal-notifier")) {
      run("terminal-notifier", ["-title", title, "-message", message, "-sound", sound]);
    } else {
      run("osascript", ["-e", `display notification "${message}" with title "${title}"`]);
    }
  }
  if (wantSpeak && has("say")) run("say", [speak]);
} else if (os === "linux") {
  if (wantNotify && has("notify-send")) {
    run("notify-send", ["-a", "Claude Code", title, message]);
  }
  if (wantSound) {
    const candidates = isDone
      ? ["/usr/share/sounds/freedesktop/stereo/complete.oga"]
      : ["/usr/share/sounds/freedesktop/stereo/message.oga"];
    let played = false;
    if (has("paplay")) {
      for (const f of candidates) run("paplay", [f]);
      played = true;
    } else if (has("pw-play")) {
      for (const f of candidates) run("pw-play", [f]);
      played = true;
    } else if (has("canberra-gtk-play")) {
      run("canberra-gtk-play", ["-i", isDone ? "complete" : "message"]);
      played = true;
    }
    if (!played) bell();
  }
  if (wantSpeak) {
    if (has("spd-say")) run("spd-say", [speak]);
    else if (has("espeak")) run("espeak", [speak]);
  }
} else if (os === "win32") {
  // Balloon tip via WinForms NotifyIcon — works without extra PowerShell modules.
  if (wantNotify) {
    const ps = [
      "Add-Type -AssemblyName System.Windows.Forms;",
      "$n = New-Object System.Windows.Forms.NotifyIcon;",
      "$n.Icon = [System.Drawing.SystemIcons]::Information;",
      "$n.Visible = $true;",
      `$n.ShowBalloonTip(5000, '${title}', '${message}', 'Info');`,
      "Start-Sleep -Seconds 6;",
      "$n.Dispose();",
    ].join(" ");
    run("powershell", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", ps]);
  }
  if (wantSound) {
    const beeps = isDone
      ? "[console]::beep(880,180);[console]::beep(988,180);[console]::beep(1175,260)"
      : "[console]::beep(1047,200)";
    run("powershell", ["-NoProfile", "-Command", beeps]);
  }
  if (wantSpeak) {
    const say = `Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak('${speak}')`;
    run("powershell", ["-NoProfile", "-Command", say]);
  }
} else {
  // Unknown platform — at least ring the terminal bell.
  if (wantSound) bell();
}
