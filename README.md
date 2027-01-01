# Animated Shorts skill for Claude

A Claude Code skill that makes 55-70 s vertical animated story shorts: 2D cartoon characters in a colourful painted 3D
world, with ink outlines, gliding cameras, narration, music and sound effects. Everything is rendered in code with three.js
and Remotion. No AI video generator.

## Use it
Open this repo in Claude Code (web, desktop or terminal). The skill loads by itself from `.claude/skills/`. Then ask:

> Make an animated short about the Great Emu War

or type `/animated-shorts` and your topic. Claude sets everything up, writes the script, and asks you to approve it before
building the video.

**In every project on your computer:** copy the skill to your personal folder:
```bash
cp -r .claude/skills/animated-shorts ~/.claude/skills/
```

## Make it yours
Edit `.claude/skills/animated-shorts/SKILL.md`. The **House rules** section holds the style defaults: captions, language,
voice, humour, sound mix, when to ask you.

## What's inside `.claude/skills/animated-shorts/`
| Path | What it is |
|---|---|
| `SKILL.md` | the pipeline, rules, look values and known traps |
| `scripts/setup.sh` | creates the `studio/` project: Remotion, Python, offline voice |
| `templates/bridge/` | full source of the example short |
| `templates/audio/` | synthesized effects, music and mix |
| `templates/studio/` | project files and helper scripts |
| `references/` | style study: measured reports and reference frames (for study only, do not publish) |

Needs Node, Python 3, ffmpeg and curl. Final 2K renders are much faster on a computer with a graphics card.

## Credits
Based on [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts), MIT licensed (see `LICENSE`).
Voice: Kokoro (Apache-2.0).
