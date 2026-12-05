# OctBot website

## Cross-repo requests

- Cross-repo requests: (1) append the request to ~/octbot/HANDOFF.md under the other repo's section, then (2) send the other session a direct message (the running sessions are 'TTS latency measurement and optimization' = bot, 'OctBot website architecture (2)' = website; check `claude agents` for the current names) saying 'New handoff item: <one line>'. If the message fails, just leave the handoff item and tell oct. The receiving agent handles it, marks it done in HANDOFF.md, and replies when finished. Anything that deploys, restarts services or changes .env still follows the usual rules (ask oct where those say to ask). Never edit the other repo directly.
- At the start of every task, read your own section of ~/octbot/HANDOFF.md and handle any open items. One Claude Code session per repo.
