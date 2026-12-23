"""Add navigation to the checked, standalone Personal viewer for GitHub Pages."""
def landing(viewer):
    marker='<span class="hint">Recorded experiment · Synthetic data</span>'
    if viewer.count(marker)!=1 or viewer.count('</head>')!=1:
        raise ValueError('Personal viewer header changed')
    head="""<meta name="description" content="Compare five generations of OpenClaw scheduling agents. See what they inherit and what NVIDIA OpenShell blocks.">
<meta property="og:title" content="LifeBranch — Controlled Agent Evolution">
<meta property="og:image" content="https://slowladin.github.io/LifeBranch/personal-08.jpg">
<meta name="referrer" content="no-referrer">
<style>
.publicLinks,footer{display:flex;align-items:center;gap:20px;flex-wrap:wrap;font-size:15px}
.publicLinks a,footer a{text-decoration:none;color:var(--blue);font-weight:550}
.publicLinks a:hover,footer a:hover{text-decoration:underline}
.publicLinks .film{background:var(--blue);border-radius:24px;color:white;padding:10px 18px}
footer{justify-content:center;padding:35px 20px}
@media(max-width:720px){.publicLinks{gap:12px;font-size:14px}.publicLinks .film{padding:9px 13px}.publicLinks .repo{display:none}}
@media(max-width:500px){.top .brand span,.publicLinks .get{display:none}}
</style>
<script>
function oldDemo(){
 if(['#choice','#mine','#blueprint','#trust','#evolution','#live','#experiment','#agents','#stress'].includes(location.hash))location.replace('simulator.html'+location.hash)
}
oldDemo()
addEventListener('hashchange',oldDemo)
</script>"""
    links="""<div class="publicLinks">
<a class="repo" href="https://github.com/slowladin/LifeBranch">GitHub</a>
<a class="get" href="https://github.com/slowladin/LifeBranch/releases/tag/v0.8.0">Get v0.8</a>
<a href="demo.html">Watch film</a>
<a class="film" href="try.html">Try one offer</a>
</div>"""
    foot="""<footer><a href="https://github.com/slowladin/LifeBranch/releases/tag/v0.8.0">Download Personal 0.8</a>
<a href="https://github.com/slowladin/LifeBranch">GitHub</a>
<a href="simulator.html">Earlier simulator</a>
<a href="controlled.html">Earlier trials</a></footer>"""
    return viewer.replace('</head>',head+'</head>').replace(marker,links).replace('</main>','</main>'+foot)
