"""Check real CUDA computation and runtime dependencies; never print secrets."""
import json, os, shutil, sys
from pathlib import Path

def main():
    import torch, diffusers, transformers, accelerate
    from diffusers import WanPipeline, AutoencoderKLWan
    if not torch.cuda.is_available():
        raise RuntimeError('No usable NVIDIA CUDA GPU. Check host driver/container GPU access.')
    x=torch.ones(4, device='cuda'); assert float(x.sum().item()) == 4.0
    root=Path(os.environ.get('LOCAL_MODEL_ROOT') or Path.home()/'SP_AI_Models')
    root.mkdir(parents=True, exist_ok=True)
    for tool in ['ffmpeg','ffprobe','espeak']:
        if not shutil.which(tool): raise RuntimeError(f'{tool} not installed')
    print(json.dumps({'gpu':torch.cuda.get_device_name(0),'vram_GiB':round(torch.cuda.get_device_properties(0).total_memory/2**30,2),'free_model_disk_GiB':round(shutil.disk_usage(root).free/2**30,2),'python':sys.version.split()[0],'torch':torch.__version__,'cuda':torch.version.cuda,'diffusers':diffusers.__version__,'transformers':transformers.__version__,'accelerate':accelerate.__version__,'cuda_tensor_test':'passed'},indent=2))
if __name__=='__main__': main()
