"""Install selected official Diffusers weights outside the project. Run in a GPU worker venv."""
import argparse, json, shutil, sys, os
from pathlib import Path
registry=json.loads((Path(__file__).resolve().parents[1]/'worker/worker/local-models.json').read_text())
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--root',type=Path,default=Path(os.environ.get('LOCAL_MODEL_ROOT') or Path.home()/'SP_AI_Models'));p.add_argument('--models',nargs='+',choices=registry,default=['wan21']);p.add_argument('--mode',choices=['text','image','both'],default='text');p.add_argument('--download',action='store_true');p.add_argument('--accept-licenses',action='store_true');a=p.parse_args()
root=a.root.expanduser().resolve();project=Path(__file__).resolve().parents[1]
if root==project or project in root.parents: p.error('Model directory must be outside the project')
repos=sorted({registry[n][mode] for n in a.models for mode in (['text','image'] if a.mode=='both' else [a.mode])})
for repo in repos: print('https://huggingface.co/'+repo, '->',root/repo.replace('/','--'))
if not a.download: sys.exit(0)
if not a.accept_licenses: p.error('Review each linked model license before confirming --accept-licenses')
import torch
from huggingface_hub import snapshot_download, HfApi
if not torch.cuda.is_available(): sys.exit('CUDA GPU not detected; install compatible PyTorch/drivers on the worker first')
print('GPU:',torch.cuda.get_device_name(0),'VRAM GiB:',round(torch.cuda.get_device_properties(0).total_memory/2**30,1))
root.mkdir(parents=True,exist_ok=True)
print('Free storage GiB:',round(shutil.disk_usage(root).free/2**30,1))
api=HfApi(); plan=[]; required=0
# Fetch metadata before large downloads. Pin each download to the returned revision.
from fnmatch import fnmatch
patterns=['*.gguf','*.onnx','*.ckpt','*.pt']
for repo in repos:
    info=api.model_info(repo,files_metadata=True)
    dest=root/repo.replace('/','--')
    for item in info.siblings:
        if any(fnmatch(item.rfilename,p) for p in patterns): continue
        if item.size is None: raise RuntimeError('Missing size metadata; cannot safely estimate storage')
        existing=dest/item.rfilename
        if not existing.is_file() or existing.stat().st_size!=item.size: required+=item.size
    plan.append((repo,info.sha,dest))
print('Estimated additional download GiB:',round(required/2**30,2))
if shutil.disk_usage(root).free < required+5*2**30: raise RuntimeError('Insufficient free storage for selected model files plus working space')
for repo,revision,dest in plan:
    for marker in dest.glob('.sp-video-*-verified.json'): marker.unlink()
    snapshot_download(repo_id=repo,revision=revision,local_dir=dest,ignore_patterns=patterns)
    if not (dest/'model_index.json').is_file(): raise RuntimeError('Missing Diffusers model index: '+repo)
print('Downloads finished; run real inference to verify readiness.')
