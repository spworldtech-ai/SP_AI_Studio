"""Run actual local Wan inference; no mock, slideshow, or API charge fallback."""
import secrets
import os, sys, json, io, base64
import torch
from PIL import Image
from diffusers import AutoencoderKLWan, WanPipeline, WanImageToVideoPipeline
from diffusers.utils import export_to_video
from transformers import CLIPVisionModel

if not torch.cuda.is_available():
    raise RuntimeError('A CUDA GPU is required')
if sys.argv[1] == '--check':
    if not os.path.isfile(os.path.join(os.environ['WAN_T2V_MODEL_DIR'], 'model_index.json')):
        raise RuntimeError('Local model is not installed')
    sys.exit(0)
with open(sys.argv[1], encoding='utf-8') as f:
    req = json.load(f)
image = req.get('image')
model = os.environ['WAN_I2V_MODEL_DIR' if image else 'WAN_T2V_MODEL_DIR']
vae = AutoencoderKLWan.from_pretrained(model, subfolder='vae', torch_dtype=torch.float32, local_files_only=True)
if image:
    encoder = CLIPVisionModel.from_pretrained(model, subfolder='image_encoder', torch_dtype=torch.float32, local_files_only=True)
    pipe = WanImageToVideoPipeline.from_pretrained(model, vae=vae, image_encoder=encoder, torch_dtype=torch.bfloat16, local_files_only=True)
else:
    pipe = WanPipeline.from_pretrained(model, vae=vae, torch_dtype=torch.bfloat16, local_files_only=True)
pipe.enable_model_cpu_offload()
width, height = (480, 832) if req['orientation'] == 'vertical' else (832, 480)
if req['orientation'] == 'square': width, height = 640, 640
args = dict(prompt=req['prompt'], negative_prompt='static image, low quality, blur, slideshow, blocky toy robot, distorted anatomy', width=width, height=height, num_frames=81, num_inference_steps=40, guidance_scale=5.0, generator=torch.Generator(device='cpu').manual_seed(secrets.randbits(63)))
if image:
    args['image'] = Image.open(io.BytesIO(base64.b64decode(image.split(',',1)[1]))).convert('RGB').resize((width,height))
with torch.inference_mode():
    frames = pipe(**args).frames[0]
export_to_video(frames, sys.argv[2], fps=16)
