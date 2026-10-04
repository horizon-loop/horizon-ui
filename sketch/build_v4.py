s=open("v2.html").read()
css = open("v4.css").read()
s=s.replace("</style>", css+"</style>",1)
s=s.replace("<title>HorizonUI — direction sketch v2 (throwaway)</title>","<title>HorizonUI — direction sketch v4 (throwaway)</title>")
s=s.replace('</head>','<script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>\n</head>',1)
s=s.replace('<span class="badge b-neutral">sketch v2 · slider moved toward polished</span>','<span class="badge b-neutral">sketch v4 · v2 + tactile keycaps · Lucide icons</span>')
s=s.replace('<a href="v1.html" class="btn ghost sm" style="text-decoration:none">Compare v1</a>','<a href="v2.html" class="btn ghost sm" style="text-decoration:none">v2</a><a href="v3.html" class="btn ghost sm" style="text-decoration:none">v3</a>')
s=s.replace('Built for tools. Finished like a product.','Built for tools. Feels like hardware.')
s=s.replace('Pills and soft wells instead of boxes, neutral selection, ink primaries, diffuse depth, IDE panels as floating islands.','v2 plus a tactile layer: raised keycaps with a lit top edge, pressed state sinks into the tray, sunken wells for search and fields, engraved separators, a live dot on the active tool.')

def tb(theme):
    L = theme=='light'
    return f'''<div data-theme="{theme}">
  <div class="tray">
    <button class="key"><i data-lucide="mouse-pointer-2"></i></button>
    <button class="key"><i data-lucide="type"></i></button>
    <button class="key{' down' if L else ''}"><i data-lucide="sticky-note"></i>{'<span class="live"></span>' if L else ''}</button>
    <button class="key"><i data-lucide="image"></i></button>
    <button class="key"><i data-lucide="link-2"></i></button>
    <button class="key{'' if L else ' down'}"><i data-lucide="pen-line"></i>{'' if L else '<span class="live"></span>'}</button>
    <span class="groove"></span>
    <button class="key"><i data-lucide="layout-grid"></i></button>
    <button class="key"><i data-lucide="align-horizontal-distribute-center"></i></button>
    <span class="groove"></span>
    <div class="well" style="width:230px"><i data-lucide="search"></i><span style="flex:1">Search</span><span class="keycap">⌘K</span></div>
    <span class="groove"></span>
    <button class="key"><i data-lucide="zoom-out"></i></button>
    <button class="key"><i data-lucide="scan"></i></button>
    <button class="key"><i data-lucide="zoom-in"></i></button>
  </div></div>'''
hero = f'''
    <div class="section enter">
      <h2>Tactile toolbar <span class="subtle" style="font-weight:400;font-size:13px">both themes always shown · hover lifts, press sinks</span></h2>
      <div class="hero-trays">{tb('light')}{tb('dark')}
        <div class="tray" style="gap:6px">
          <button class="key ai-key down"><i data-lucide="sparkles"></i><span class="live" style="background:var(--ai2);box-shadow:0 0 8px var(--ai2)"></span></button>
          <button class="key"><i data-lucide="play"></i></button>
          <button class="key"><i data-lucide="bug"></i></button>
          <button class="key"><i data-lucide="square" style="color:var(--danger)"></i></button>
          <span class="groove"></span>
          <button class="key"><i data-lucide="git-branch"></i></button>
          <button class="key"><i data-lucide="terminal"></i></button>
          <button class="key"><i data-lucide="settings-2"></i></button>
        </div>
      </div>
    </div>
'''
marker='    <!-- FOUNDATIONS -->'
s=s.replace(marker, hero+marker,1)

a = s.index('<div class="row" style="gap:2px">\n            <button class="btn ghost iconbtn"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5v9l7-4.5z"/></svg></button>')
b = s.index('</div>', s.index('class="tooltip"', a)) + 6
s = s[:a] + '''<div class="row" style="gap:10px">
            <div class="tray" style="padding:5px;gap:5px;border-radius:15px"><button class="key sm"><i data-lucide="play"></i></button><button class="key sm"><i data-lucide="bug"></i></button><button class="key sm down"><i data-lucide="list-filter"></i></button><span class="groove" style="height:18px"></span><button class="key sm"><i data-lucide="rotate-cw"></i></button></div>
            <span style="white-space:nowrap" class="tooltip">Run 'InvoiceServiceTest' <span style="opacity:.55" class="mono">⌃R</span></span>
          </div>''' + s[b:]

a = s.index('<button class="btn ghost iconbtn sm" style="border-radius:999px"><svg viewBox="0 0 16 16" fill="currentColor" style="color:var(--danger)">')
b = s.index('</div>', a)
s = s[:a] + '''<div class="tray"><button class="key"><i data-lucide="square" style="color:var(--danger)"></i></button><span class="groove" style="height:16px"></span><button class="key ai-key down"><i data-lucide="sparkles"></i><span class="live" style="width:6px;height:6px;top:3px;right:3px;background:var(--ai2);box-shadow:0 0 6px var(--ai2)"></span></button><button class="key"><i data-lucide="search"></i></button><button class="key"><i data-lucide="settings"></i></button></div>
        ''' + s[b:]

a = s.index('<div class="stripe">'); b = s.index('<div class="island panel">', a)
s = s[:a] + '''<div class="stripe">
            <span class="s on"><i data-lucide="folder-tree"></i></span>
            <span class="s"><i data-lucide="git-commit-horizontal"></i></span>
            <span class="s"><i data-lucide="list-tree"></i></span>
            <span style="flex:1"></span>
            <span class="s"><i data-lucide="square-terminal"></i></span>
            <span class="s"><i data-lucide="triangle-alert"></i></span>
          </div>
          ''' + s[b:]

KT = '<span class="mono-badge" style="background:var(--cat2)">KT</span>'
s = s.replace("""const kt = '<svg viewBox="0 0 16 16"><path d="M3 3h10L8 8l5 5H3z" fill="var(--cat2)"/></svg>';""", f"const kt = '{KT}';")
s = s.replace("""const java = '<svg viewBox="0 0 16 16" fill="none" stroke="var(--cat4)" stroke-width="1.3" stroke-linecap="round"><path d="M4 9.5h7v1.5a2.5 2.5 0 0 1-2.5 2.5h-2A2.5 2.5 0 0 1 4 11zM11 10h1a1.5 1.5 0 0 0 0-3h-1M7 2.5c1 1 -1 2 0 3.5"/></svg>';""",
 """const java = '<span class="mono-badge" style="background:var(--cat4)">JV</span>';""")
for pre in ['<svg viewBox="0 0 16 16">', '<svg width="14" height="14" viewBox="0 0 16 16">', '<svg width="12" height="12" viewBox="0 0 16 16">']:
    s = s.replace(pre + '<path d="M3 3h10L8 8l5 5H3z" fill="var(--cat2)"/></svg>', KT)
s = s.replace('Ask Claude…','Ask Apollo…').replace('Ask Claude','Ask Apollo').replace('Explain with Claude','Explain with Apollo')
s = s.replace('>Claude<','>Apollo<').replace('&nbsp;&nbsp;Claude<','&nbsp;&nbsp;Apollo<').replace('Claude · acting','Apollo · acting')
s = s.replace('Opus 5.5','Apollo Deep').replace('opus-5.5','apollo-deep')
s = s.replace('document.fonts.ready.then(() => {','lucide.createIcons();\ndocument.fonts.ready.then(() => {',1)
open("index.html","w").write(s)
print("Claude left:", s.count("Claude"), "| lucide icons:", s.count("data-lucide"), "| K-logo left:", s.count('M3 3h10L8 8l5 5H3z'))
