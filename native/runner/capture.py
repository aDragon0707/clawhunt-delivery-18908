# Capture a single authorized project's rendered client, including when occluded.
# No desktop capture or input. Reject other windows and any login overlays.
import ctypes as c,sys,re,pathlib
from ctypes import wintypes as w
from PIL import Image
user=c.WinDLL("user32")
gdi=c.WinDLL("gdi32")
handle=int(sys.argv[1])
assert handle>0 and re.fullmatch('[a-zA-Z0-9-]+',sys.argv[2])
title=c.create_unicode_buffer(240)
user.GetWindowTextW(handle,title,240)
assert title.value.startswith('shiguang-course - 微信开发者工具')
user.SetProcessDPIAware()
r=w.RECT()
assert user.GetClientRect(handle,c.byref(r))
W,H=r.right,r.bottom
if W<1000 or H<800:print('small window',W,H);sys.exit(0)
user.GetDC.restype=gdi.CreateCompatibleDC.restype=gdi.CreateCompatibleBitmap.restype=gdi.SelectObject.restype=w.HANDLE
dc=user.GetDC(handle)
mem=gdi.CreateCompatibleDC(w.HANDLE(dc))
bm=gdi.CreateCompatibleBitmap(w.HANDLE(dc),W,H)
old=gdi.SelectObject(w.HANDLE(mem),w.HANDLE(bm))
buf=c.create_string_buffer(W*H*4)
try:
 assert user.PrintWindow(handle,w.HANDLE(mem),3)
 assert gdi.GetBitmapBits(w.HANDLE(bm),len(buf),buf)==len(buf)
 image=Image.frombytes('RGB',(W,H),buf,'raw','BGRX')
finally:
 gdi.SelectObject(w.HANDLE(mem),w.HANDLE(old));gdi.DeleteObject(w.HANDLE(bm))
 gdi.DeleteDC(w.HANDLE(mem));user.ReleaseDC(handle,w.HANDLE(dc))
print('client',W,H)
if (W,H)!=(1878,1500):sys.exit(0)
colors=[image.getpixel((x,y)) for x in range(120,410,10) for y in range(305,600,10)]
ratio=sum(min(pixel)>180 for pixel in colors)/len(colors)
if ratio<0.78:
 print('partial viewport, top excluded')
 top=674
else:top=228
out=pathlib.Path('shots');out.mkdir(exist_ok=True)
region=image.crop((94,top,657,1445))
if len(region.getcolors(1000000))<40:print('no visible view');sys.exit(0)
region.save(out/(sys.argv[2]+'.png'))
print(region.size)
