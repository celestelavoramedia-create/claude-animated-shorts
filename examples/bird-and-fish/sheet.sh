#!/bin/sh
# contact sheet of ${BUILD:-build}/stills
ffmpeg -y -loglevel error -pattern_type glob -i "${BUILD:-build}/stills/*.jpg" -vf "scale=360:-1,tile=${1:-6x2}:padding=6" -frames:v 1 ${BUILD:-build}/sheet.jpg
