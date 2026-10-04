import re
s=open("v5.html").read()
s=s.replace("</style>", open("v6.css").read()+"</style>",1)
s=s.replace("<title>HorizonUI — direction sketch v5 (throwaway)</title>","<title>HorizonUI — direction sketch v6 (throwaway)</title>")
s=s.replace('sketch v5 · tactile surfaces everywhere','sketch v6 · HorizonUI signature details')
s=s.replace('<a href="v2.html" class="btn ghost sm" style="text-decoration:none">v2</a><a href="v4.html" class="btn ghost sm" style="text-decoration:none">v4</a>',
            '<a href="v2.html" class="btn ghost sm" style="text-decoration:none">v2</a><a href="v5.html" class="btn ghost sm" style="text-decoration:none">v5</a>')
# 3. live dots -> horizon bars
s=re.sub(r'<span class="live"[^>]*></span>', '<span class="bar"></span>', s)
# 4. status pills: add lamp sockets
s=s.replace('<span class="status-pill"><i data-lucide="circle-check" class="ok"></i>Synced</span>','<span class="status-pill"><span class="lamp ok"><i></i></span>Synced</span>')
s=s.replace('<span class="status-pill"><i data-lucide="refresh-cw" class="warn spin-slow"></i>Offline · 4 queued</span>',
 '<span class="status-pill"><span class="lamp"><svg class="gauge" viewBox="0 0 20 20" fill="none" stroke-width="3" stroke-linecap="round"><circle class="trk" cx="10" cy="10" r="7"/><circle class="val" cx="10" cy="10" r="7" stroke-dasharray="44" stroke-dashoffset="30"/></svg></span>Offline · 4 queued</span>')
s=s.replace('<span class="status-pill"><i data-lucide="circle-alert" class="err"></i>Sync error</span>','<span class="status-pill"><span class="lamp err"><i></i></span>Sync error</span>')
s=s.replace('<span class="status-pill"><i data-lucide="sparkles" class="ai"></i><span class="ai-shimmer">Apollo · acting</span></span>','<span class="status-pill"><span class="lamp ai"><i></i></span><span class="ai-shimmer">Apollo · acting</span></span>')
# 8. action bar: fused cluster with wide ink confirm, count chip
for theme_down in ["down", ""]:
    pass
s=re.sub(r'<span class="count">· 3 hunks</span>\s*<span style="flex:1"></span>\s*<button class="key square"><i data-lucide="ellipsis"></i></button>\s*<button class="key square"><i data-lucide="share"></i></button>\s*<button class="key square ?(?:down)?"><i data-lucide="check"></i></button>',
 '<span class="count-chip">3 hunks</span><span style="flex:1"></span><div class="cluster"><button class="key square"><i data-lucide="ellipsis"></i></button><button class="key square"><i data-lucide="share"></i></button><button class="key square confirm"><i data-lucide="check"></i></button></div>', s)
s=s.replace('<span class="count">+18 −7</span>','<span class="count-chip" style="letter-spacing:.04em"><span style="color:var(--success-fg)">+18</span>&nbsp;<span style="color:var(--danger-fg)">−7</span></span>')
s=s.replace('<span class="status-pill" style="height:30px;box-shadow:none;background:transparent;padding-left:6px"><i data-lucide="git-branch" style="color:var(--fg-muted)"></i>feature/rate-table</span>','<span class="branch-label"><i data-lucide="git-branch"></i>feature/rate-table</span>')
open("index.html","w").write(s)
print("bars:", s.count('class="bar"'), "lamps:", s.count('class="lamp'), "clusters:", s.count('class="cluster"'))
