"""Local-only diffusion inference. No external inference API or mock output."""
import secrets, hashlib
import argparse, base64, io, json, os, pathlib, sys
from pathlib import Path
REGISTRY=json.loads(Path(__file__).with_name('local-models.json').read_text())

def candidates(mode):
    root=Path(os.environ.get('LOCAL_MODEL_ROOT') or str(Path.home()/'SP_AI_Models')).expanduser()
    order=os.environ.get('LOCAL_MODEL_ORDER','wan22,wan21,ltx,cogvideox').split(',')
    for name in dict.fromkeys(s.strip() for s in order):
        if name not in REGISTRY: continue
        spec=REGISTRY[name]
        path=root/spec[mode].replace('/','--')
        if not (path/'model_index.json').is_file(): continue
        if os.environ.get('LOCAL_REQUIRE_SMOKE')=='true':
            try:
                receipt=json.loads((path/f'.sp-video-{mode}-verified.json').read_text())
                if receipt['model']!=name or receipt['mode']!=mode or receipt['repo']!=spec[mode] or receipt['registrySha256']!=hashlib.sha256(Path(__file__).with_name('local-models.json').read_bytes()).hexdigest() or receipt['adapterSha256']!=hashlib.sha256(Path(__file__).read_bytes()).hexdigest() or float(receipt['duration'])<4.65 or not receipt['footageSha256']: continue
            except (OSError, ValueError, KeyError, TypeError): continue
        yield name,spec,path

def main():
    p=argparse.ArgumentParser();p.add_argument('--check',choices=['text','image']);p.add_argument('request',nargs='?');p.add_argument('output',nargs='?');a=p.parse_args()
    import torch, diffusers
    from PIL import Image
    from diffusers.utils import export_to_video
    if not torch.cuda.is_available(): raise RuntimeError('CUDA GPU unavailable')
    torch.ones(1,device='cuda').sum().item()
    req={} if a.check else json.loads(Path(a.request).read_text(encoding='utf-8'))
    mode=a.check or ('image' if req.get('image') else 'text')
    available=list(candidates(mode))
    if a.check:
        if not any(hasattr(diffusers,s[mode+'Class']) for _,s,_ in available): raise RuntimeError('No compatible installed model')
        return
    if not available: raise RuntimeError('No installed model for '+mode)
    import gc
    for name,spec,path in available:
        pipe=None
        try:
            cls=getattr(diffusers,spec[mode+'Class'])
            dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
            extra={}
            if name.startswith('wan'):
                extra['vae']=diffusers.AutoencoderKLWan.from_pretrained(str(path),subfolder='vae',torch_dtype=torch.float32,local_files_only=True)
            pipe=cls.from_pretrained(str(path),torch_dtype=dtype,local_files_only=True,**extra)
            pipe.enable_model_cpu_offload()
            w,h=spec['width'],spec['height']
            # CogVideoX 5B is trained for landscape; downstream pads to target orientation.
            if name!='cogvideox' and req.get('orientation')=='vertical': w,h=h,w
            args=dict(prompt=req['prompt'],width=w,height=h,num_frames=spec['frames'],num_inference_steps=40,generator=torch.Generator(device='cpu').manual_seed(secrets.randbits(63)))
            if name=='ltx': args['frame_rate']=spec['fps']
            if mode=='image': args['image']=Image.open(io.BytesIO(base64.b64decode(req['image'].split(',',1)[1],validate=True))).convert('RGB').resize((w,h))
            with torch.inference_mode(): frames=pipe(**args).frames[0]
            export_to_video(frames,a.output,fps=spec['fps'])
            print(json.dumps({'model':name})); return
        except Exception as exc:
            print(f'{name}: {type(exc).__name__}',file=sys.stderr)
            Path(a.output).unlink(missing_ok=True)
        finally:
            del pipe
            gc.collect();torch.cuda.empty_cache()
    raise RuntimeError('All configured local models failed')
if __name__=='__main__': main()
