import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {copyFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const run=promisify(execFile);
export async function stageFont(dir,{bold=false}={}) {
  const name=bold?'sp-bold.ttf':'sp-regular.ttf';
  const windows=process.platform==='win32';
  const raw=process.env[bold?'VIDEO_FONT_BOLD_PATH':'VIDEO_FONT_PATH'];
  const configured=!windows&&/^[A-Za-z]:[\\/]/.test(raw||'')?undefined:raw;
  const source=configured||(windows?join(process.env.WINDIR||'C:\\Windows','Fonts',bold?'arialbd.ttf':'arial.ttf'):join('/usr/share/fonts/truetype/dejavu',bold?'DejaVuSans-Bold.ttf':'DejaVuSans.ttf'));
  try {await copyFile(source,join(dir,name));} catch(error){throw new Error(`Video font unavailable: ${source}. Set ${bold?'VIDEO_FONT_BOLD_PATH':'VIDEO_FONT_PATH'} to an installed TTF font.`,{cause:error});}
  return name;
}
export async function narrate(text,wav) {
  const speech=String(text).slice(0,4000);
  const tts=process.env.TTS_PATH||'espeak';
  try {await run(tts,['-v','en','-s','155','-w',wav,speech],{timeout:60000});return;}
  catch(error){if(process.platform!=='win32'||error.code!=='ENOENT'||tts!=='espeak')throw error;}
  // Windows PowerShell ships with the desktop System.Speech API. Use data files,
  // not interpolation into executable PowerShell source.
  const textfile=wav+'.txt';
  await writeFile(textfile,speech,'utf8');
  const command="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; try { $s.SetOutputToWaveFile($env:SP_NARRATION_WAV); $s.Speak([System.IO.File]::ReadAllText($env:SP_NARRATION_TEXT,[System.Text.Encoding]::UTF8)) } finally { $s.Dispose() }";
  await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{timeout:60000,windowsHide:true,env:{...process.env,SP_NARRATION_WAV:wav,SP_NARRATION_TEXT:textfile}});
}
