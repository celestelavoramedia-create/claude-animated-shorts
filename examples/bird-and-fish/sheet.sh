#!/bin/sh
# contact sheet of build/stills
ffmpeg -y -loglevel error -pattern_type glob -i 'build/stills/*.jpg' -vf "scale=360:-1,tile=${1:-6x2}:padding=6" -frames:v 1 build/sheet.jpg
