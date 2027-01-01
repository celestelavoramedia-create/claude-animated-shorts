#!/bin/bash
# frames + mix + subtitles -> final video (single encode, straight from the rendered frames)
set -e; python3 subs.py >/dev/null
ffmpeg -nostdin -y -loglevel error -framerate 30 -i .build/frames1080/%05d.jpg -i audio/mix.wav -vf "ass=out/subs.ass,scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 18 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart out/the-island-that-was-a-warship.mp4
