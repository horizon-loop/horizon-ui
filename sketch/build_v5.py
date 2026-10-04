s=open("v4.html").read()
s=s.replace("</style>", open("v5.css").read()+"</style>",1)
s=s.replace("<title>HorizonUI — direction sketch v4 (throwaway)</title>","<title>HorizonUI — direction sketch v5 (throwaway)</title>")
s=s.replace('sketch v4 · v2 + tactile keycaps · Lucide icons','sketch v5 · tactile surfaces everywhere')
s=s.replace('<a href="v2.html" class="btn ghost sm" style="text-decoration:none">v2</a><a href="v3.html" class="btn ghost sm" style="text-decoration:none">v3</a>',
            '<a href="v2.html" class="btn ghost sm" style="text-decoration:none">v2</a><a href="v4.html" class="btn ghost sm" style="text-decoration:none">v4</a>')

def palette(theme):
    return f'''<div data-theme="{theme}" style="display:flex;gap:28px;align-items:flex-start;flex-wrap:wrap;justify-content:center">
  <div class="t-panel" style="width:470px">
    <div class="t-search"><i data-lucide="search"></i><span style="flex:1">rate<span class="caret"></span></span><span class="keycap">⌘K</span></div>
    <div class="t-list">
      <div class="t-eyebrow"><span>Files</span><span>3</span></div>
      <div class="t-row sel"><i data-lucide="file-code-2"></i><span><span class="t-match">Rate</span>Table.kt</span><span class="keycap" style="margin-left:auto">↵</span></div>
      <div class="t-row"><i data-lucide="folder"></i><span>billing/<span class="t-match">rate</span>s</span><span class="meta">4 files</span></div>
      <div class="t-row"><i data-lucide="link"></i><span>docs.horizon.dev/<span class="t-match">rate</span>-limits</span><span class="meta">link</span></div>
      <div class="t-eyebrow"><span>Actions</span><span></span></div>
      <div class="t-row"><i data-lucide="sparkles" style="color:var(--ai2)"></i><span>Ask Apollo about <b style="font-weight:600">rate</b>…</span><span class="sc">⌘J</span></div>
      <div class="t-row"><i data-lucide="copy-plus"></i><span>Duplicate</span><span class="sc">⌘D</span></div>
      <div class="t-row"><i data-lucide="pin"></i><span>Pin to sidebar</span><span class="sc">⌥P</span></div>
      <div class="t-row"><i data-lucide="share"></i><span>Export…</span><span class="sc">⇧⌘E</span></div>
    </div>
  </div>
  <div class="t-panel t-list" style="width:330px">
    <div class="t-row"><i data-lucide="undo-2"></i><span>Undo</span><span class="sc">⌘Z</span></div>
    <div class="t-row"><i data-lucide="redo-2"></i><span>Redo</span><span class="sc">⇧⌘Z</span></div>
    <div class="t-groove"></div>
    <div class="t-row"><i data-lucide="group"></i><span>Extract method</span><span class="sc">⌥⌘M</span></div>
    <div class="t-row {'sel' if theme=='dark' else ''}"><i data-lucide="text-cursor-input"></i><span>Rename symbol</span><span class="sc">⇧F6</span></div>
    <div class="t-row"><i data-lucide="clipboard"></i><span>Paste</span><span class="sc">⌘V</span></div>
    <div class="t-groove"></div>
    <div class="t-row"><i data-lucide="scan"></i><span>Capture area</span><span class="sc">⇧⌘C</span></div>
    <div class="t-row"><i data-lucide="sparkles" style="color:var(--ai2)"></i><span>Ask Apollo</span><span class="sc">⌘J</span></div>
  </div>
  <div style="display:flex;flex-direction:column;gap:22px;align-items:flex-start">
    <div style="display:flex;gap:12px;flex-wrap:wrap">
      <span class="status-pill"><i data-lucide="circle-check" class="ok"></i>Synced</span>
      <span class="status-pill"><i data-lucide="refresh-cw" class="warn spin-slow"></i>Offline · 4 queued</span>
      <span class="status-pill"><i data-lucide="circle-alert" class="err"></i>Sync error</span>
      <span class="status-pill"><i data-lucide="sparkles" class="ai"></i><span class="ai-shimmer">Apollo · acting</span></span>
    </div>
    <div class="action-bar" style="width:520px">
      <button class="key round"><i data-lucide="x"></i></button>
      <span class="title">InvoiceService.kt</span><span class="count">· 3 hunks</span>
      <span style="flex:1"></span>
      <button class="key square"><i data-lucide="ellipsis"></i></button>
      <button class="key square"><i data-lucide="share"></i></button>
      <button class="key square {'down' if theme=='light' else ''}"><i data-lucide="check"></i></button>
    </div>
    <div class="action-bar" style="width:520px">
      <span class="status-pill" style="height:30px;box-shadow:none;background:transparent;padding-left:6px"><i data-lucide="git-branch" style="color:var(--fg-muted)"></i>feature/rate-table</span>
      <span style="flex:1"></span>
      <span class="count">+18 −7</span>
      <button class="btn secondary sm">Discard</button>
      <button class="btn primary sm">Commit</button>
    </div>
  </div>
</div>'''

section = f'''
    <div class="section enter">
      <h2>Tactile surfaces <span class="subtle" style="font-weight:400;font-size:13px">palette · context menu · status · action bars — hover a row: the selection sinks</span></h2>
      <div class="hero-trays" style="gap:40px">{palette('light')}</div>
      <div class="hero-trays" data-theme="dark" style="gap:40px;margin-top:20px;background:oklch(13% 0.003 264)">{palette('dark')}</div>
      <p class="subtle" style="font-size:12.5px;margin:12px 4px 0" ><span class="mono" style="letter-spacing:.12em;text-transform:uppercase;font-size:11px">14.5 in rows · 12.5 mono caps in status · keycaps for shortcuts and confirm</span></p>
    </div>
'''
marker='    <!-- FOUNDATIONS -->'
s=s.replace(marker, section+marker,1)

# JS: sinking selection follows hover in palette lists (keep one selected)
s=s.replace('lucide.createIcons();','''lucide.createIcons();
document.querySelectorAll('.t-list').forEach(list => {
  list.querySelectorAll('.t-row').forEach(r => r.addEventListener('mouseenter', () => { list.querySelectorAll('.t-row').forEach(x => x.classList.remove('sel')); r.classList.add('sel'); }));
});''',1)
s=s.replace('.t-row.sel, .t-list:not(.static) .t-row:hover','.t-row.sel')
open("index.html","w").write(s)
print("ok", s.count("t-row"))
