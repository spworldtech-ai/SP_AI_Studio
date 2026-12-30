"""Exercise the actual local model adapter. Write readiness only after valid moving MP4."""
import argparse, base64, hashlib, json, os, subprocess, sys, tempfile, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ADAPTER=ROOT/'worker/worker/local-video.py'
REGISTRY=json.loads(ADAPTER.with_name('local-models.json').read_text())

def validate_video(output):
    meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(output)]))
    duration=float(meta['format']['duration'])
    if not 4.65 <= duration <= 15: raise RuntimeError(f'Unexpected video duration: {duration}')
    pixels=subprocess.check_output(['ffmpeg','-v','error','-i',str(output),'-vf','fps=2,scale=64:64,format=gray','-f','rawvideo','-'])
    frames=[pixels[i:i+4096] for i in range(0,len(pixels),4096) if len(pixels[i:i+4096])==4096]
    if len(frames)<2 or not any(sum(abs(a-b) for a,b in zip(frames[0],frame))/4096>0.5 for frame in frames[1:]): raise RuntimeError('Static or invalid footage')
    return duration, hashlib.sha256(pixels).hexdigest()

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--model',required=True,choices=REGISTRY);p.add_argument('--mode',choices=['text','image'],default='text');p.add_argument('--image',type=Path);p.add_argument('--orientation',choices=['vertical','horizontal'],default='vertical');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
    if a.mode=='image' and not a.image: p.error('--image is required for image smoke tests; use an authorized PNG or JPEG')
    root=Path(os.environ.get('LOCAL_MODEL_ROOT') or Path.home()/'SP_AI_Models').expanduser()
    folder=root/REGISTRY[a.model][a.mode].replace('/','--')
    marker=folder/f'.sp-video-{a.mode}-verified.json'
    marker.unlink(missing_ok=True)
    if not (folder/'model_index.json').is_file(): raise RuntimeError('Download the selected model first')
    req={'prompt':'A colorful toy robot walks across a bright laboratory, waving its hand as the camera tracks sideways, natural motion, detailed materials.','orientation':a.orientation}
    if a.mode=='image':
        from PIL import Image
        import io
        buf=io.BytesIO();Image.open(a.image).convert('RGB').save(buf,format='JPEG');req['image']='data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode()
    a.output.parent.mkdir(parents=True,exist_ok=True);a.output.unlink(missing_ok=True)
    env={**os.environ,'LOCAL_MODEL_ORDER':a.model,'LOCAL_REQUIRE_SMOKE':'false'}
    with tempfile.TemporaryDirectory() as tmp:
        request=Path(tmp)/'request.json';request.write_text(json.dumps(req))
        try:
            result=subprocess.run([sys.executable,str(ADAPTER),str(request),str(a.output)],env=env,check=True,text=True,stdout=subprocess.PIPE,timeout=3600)
            info=json.loads(result.stdout.strip().splitlines()[-1]);assert info['model']==a.model
            duration,digest=validate_video(a.output)
            data={'model':a.model,'mode':a.mode,'repo':REGISTRY[a.model][a.mode],'registrySha256':hashlib.sha256(ADAPTER.with_name('local-models.json').read_bytes()).hexdigest(),'adapterSha256':hashlib.sha256(ADAPTER.read_bytes()).hexdigest(),'duration':duration,'footageSha256':digest,'verifiedAt':int(time.time())}
            pending=marker.with_suffix('.tmp');pending.write_text(json.dumps(data));pending.replace(marker)
            print(json.dumps(data,indent=2));print('Real inference and motion validation passed; inspect MP4 visually before enabling users.')
        except BaseException:
            a.output.unlink(missing_ok=True);raise
if __name__=='__main__':main()
