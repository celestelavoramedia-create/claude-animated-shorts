#!/bin/bash
# sheet.sh <dir> <out.jpg> [cols]: contact sheet of stills
montage "$1"/*.jpg -tile "${3:-5}x" -geometry 360x640+3+3 "$2" 2>/dev/null || python3 - "$@" <<'P'
import sys,glob;from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+"/*.jpg"));c=int(sys.argv[3]) if len(sys.argv)>3 else 5
s=Image.new("RGB",(c*364,-(-len(fs)//c)*644))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((360,640),Image.LANCZOS),(i%c*364,i//c*644))
s.save(sys.argv[2],quality=88)
P
