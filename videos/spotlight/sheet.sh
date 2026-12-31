#!/bin/sh
# sheet.sh dir out.jpg cols
montage "$1"/*.jpg -tile "$3"x -geometry 400x+6+6 "$2" 2>/dev/null || python3 - "$1" "$2" "$3" <<'P'
import sys,glob;from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1]+'/*.jpg'));c=int(sys.argv[3]);w,h=360,640;r=-(-len(fs)//c);S=Image.new('RGB',(c*(w+4),r*(h+4)))
for i,f in enumerate(fs):
    m=Image.open(f).resize((w,h));ImageDraw.Draw(m).text((6,6),f[-8:-4],fill='white',stroke_fill='black',stroke_width=2);S.paste(m,((i%c)*(w+4),(i//c)*(h+4)))
S.save(sys.argv[2])
P
