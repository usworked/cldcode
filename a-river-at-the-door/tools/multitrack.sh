#!/bin/sh
# The film with its soundtrack split into selectable tracks: 1 Mix (the master), 2 Music, 3 Ambience, 4 Voice, 5 SFX.
# Needs a-river-at-the-door.mp4 (build.sh) and stems/ (mix.py). Players such as VLC or mpv switch tracks from their audio menu;
# an editor (Premiere, Resolve, Final Cut) imports each track as its own audio clip.
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd); cd "$HERE"
[ -x /root/ffmpeg7/ffmpeg ] && PATH=/root/ffmpeg7:$PATH
ffmpeg -y -loglevel error -i a-river-at-the-door.mp4 -i stems/1-music.flac -i stems/2-ambience.flac -i stems/3-voice.flac -i stems/4-sfx.flac \
  -map 0:v -map 0:a -map 1:a -map 2:a -map 3:a -map 4:a -c:v copy -c:a:0 copy -c:a:1 aac -b:a:1 256k -c:a:2 aac -b:a:2 256k -c:a:3 aac -b:a:3 256k -c:a:4 aac -b:a:4 256k \
  -metadata:s:a:0 title="Mix" -metadata:s:a:0 handler_name="Mix" -metadata:s:a:1 title="Music" -metadata:s:a:1 handler_name="Music" -metadata:s:a:2 title="Ambience" -metadata:s:a:2 handler_name="Ambience" -metadata:s:a:3 title="Voice" -metadata:s:a:3 handler_name="Voice" -metadata:s:a:4 title="SFX" -metadata:s:a:4 handler_name="SFX" \
  -metadata:s:a language=eng -disposition:a:0 default -disposition:a:1 0 -disposition:a:2 0 -disposition:a:3 0 -disposition:a:4 0 \
  -shortest -movflags +faststart a-river-at-the-door_multitrack.mp4
echo "$HERE/a-river-at-the-door_multitrack.mp4"
