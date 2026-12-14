"""Download AI-made guide pictures and shrink them for the app.

    python3 tools/art/ai/fetch.py tools/art/ai/batch1-medical.txt

Each line of the list is "<name> <higgsfield file id>". Pictures land in
assets/show/ai/<name>.webp at 1080x780 (the Show me picture shape). Needs Pillow.
"""
import io, os, sys, urllib.request
from PIL import Image

BASE = 'https://d8j0ntlcm91z4.cloudfront.net/user_31QilUfL6rwml4FN1w6uJuHRsvY/hf_'
W, H = 1080, 780
out = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'show', 'ai')
os.makedirs(out, exist_ok=True)
total = 0
for line in open(sys.argv[1]):
    if not line.strip() or line.startswith('#'):
        continue
    name, fid = line.split()
    dest = os.path.join(out, name + '.webp')
    if os.path.exists(dest) and '--force' not in sys.argv:
        continue
    req = urllib.request.Request(BASE + fid + '.png', headers={'User-Agent': 'Mozilla/5.0'})
    im = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=120).read())).convert('RGB')
    scale = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    left, top = (im.width - W) // 2, (im.height - H) // 2
    im.crop((left, top, left + W, top + H)).save(dest, 'WEBP', quality=78, method=6)
    total += os.path.getsize(dest)
    print(name, os.path.getsize(dest) // 1024, 'KB')
print('done,', total // 1024, 'KB new')
