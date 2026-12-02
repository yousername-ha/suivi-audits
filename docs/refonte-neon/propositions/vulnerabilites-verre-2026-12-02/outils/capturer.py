from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
import json,hashlib,struct,re
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parents[1]
def luminance(css):
 rgb=[int(v)/255 for v in re.findall(r'\d+',css)[:3]]
 rgb=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
 return sum(v*c for v,c in zip(rgb,[.2126,.7152,.0722]))
r={'date':datetime.now(ZoneInfo('Europe/Paris')).isoformat(timespec='seconds'),'sourceApplication':'fc603e2192eafd7e9fcd280a2cd6640990cf4ad3','type':'Maquette HTML/CSS de validation, indépendante du frontend React ; données entièrement fictives.','cas':[],'erreurs':[],'requetesExternes':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1920,1080),(1440,1000),(1280,900)]:
  for theme in ['clair','sombre']:
   page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,locale='fr-FR',reduced_motion='reduce')
   page.on('pageerror',lambda e:r['erreurs'].append(str(e)))
   page.on('request',lambda q:r['requetesExternes'].append(q.url) if not q.url.startswith('http://127.0.0.1:3197/') else None)
   page.goto(f'http://127.0.0.1:3197/?theme={theme}',wait_until='networkidle');page.evaluate('document.fonts.ready')
   m=page.evaluate('''()=>({largeur:innerWidth,hauteur:innerHeight,documentLargeur:document.documentElement.scrollWidth,documentHauteur:document.documentElement.scrollHeight,font:getComputedStyle(document.body).fontFamily,fond:getComputedStyle(document.body).backgroundColor,encre:getComputedStyle(document.body).color,panneaux:[...document.querySelectorAll('.panel')].map(e=>({nom:e.querySelector('h2').textContent,hauteur:e.clientHeight,contenu:e.scrollHeight,filtre:getComputedStyle(e).backdropFilter})),table:{hauteur:document.querySelector('.table-scroll').clientHeight,contenu:document.querySelector('.table-scroll').scrollHeight},pointsRadar:document.querySelectorAll('.radar-point').length})''')
   ratio=(max(luminance(m['fond']),luminance(m['encre']))+.05)/(min(luminance(m['fond']),luminance(m['encre']))+.05)
   assert ratio>=4.5,(theme,m['fond'],m['encre'],ratio)
   assert (luminance(m['fond'])<.08 if theme=='sombre' else luminance(m['fond'])>.8)
   m['contrasteTextePage']=round(ratio,2)
   assert m['documentLargeur']<=w,(w,m)
   assert m['pointsRadar']==82
   assert all(v['contenu']<=v['hauteur']+1 for v in m['panneaux']),m['panneaux']
   assert all('blur(16px)' in v['filtre'] for v in m['panneaux'])
   assert m['table']['contenu']>m['table']['hauteur']
   if w==1920:assert m['documentHauteur']==h
   fn=f'vulnerabilites-verre-{theme}-{w}.png';page.screenshot(path=str(D/'captures'/fn),full_page=True)
   page.get_by_role('button',name='Exploitées',exact=True).click();assert page.locator('tbody tr:visible').count()==1
   page.get_by_role('button',name='À confirmer',exact=True).click();assert page.locator('tbody tr:visible').count()==1
   page.get_by_role('button',name='Toutes',exact=True).click();assert page.locator('tbody tr:visible').count()==6
   page.get_by_role('button',name='Rechercher',exact=True).click();page.locator('#search-input').fill('277x');assert page.locator('tbody tr:visible').count()==1
   page.locator('#search-input').fill('introuvable');assert page.locator('#empty-state').is_visible()
   page.locator('#search-input').fill('');page.get_by_role('button',name='Rechercher',exact=True).click()
   page.get_by_role('button',name='Filtres',exact=True).click();page.locator('#priority-filter').select_option('P1');assert page.locator('tbody tr:visible').count()==1
   page.keyboard.press('Escape');assert page.locator('#filter-panel').is_hidden();assert page.locator('#filter-button').evaluate('e=>e===document.activeElement')
   page.get_by_role('button',name='Filtres',exact=True).click();page.locator('#reset-filters').click();page.keyboard.press('Escape');assert page.locator('tbody tr:visible').count()==6
   row=page.locator('tbody tr').first;row.locator('td').nth(3).click();assert page.locator('#row-detail').is_visible();page.get_by_role('button',name='Fermer',exact=True).click()
   row.focus();page.keyboard.press('Enter');assert page.locator('#row-detail').is_visible();page.keyboard.press('Escape');assert page.locator('#row-detail').is_hidden()
   original=page.locator('html').get_attribute('data-theme');page.locator('#theme-button').click();assert page.locator('html').get_attribute('data-theme')!=original;page.locator('#theme-button').click();assert page.locator('html').get_attribute('data-theme')==original
   m['theme']=theme;m['capture']='captures/'+fn;m['interactions']='Filtres, recherche, état vide, Échap/focus, ouverture par la ligne et Entrée, fermeture et bascule du thème : réussis localement.';r['cas'].append(m)
   page.close()
 # Détail HD pour observer le verre : rendu navigateur à 2 pixels physiques par pixel CSS, sans retouche.
 page=b.new_page(viewport={'width':1920,'height':1080},device_scale_factor=2,locale='fr-FR',reduced_motion='reduce')
 page.goto('http://127.0.0.1:3197/',wait_until='networkidle');page.evaluate('document.fonts.ready');page.locator('.priority-card').screenshot(path=str(D/'captures/verre-detail-hd.png'))
 page.close();b.close()
assert not r['erreurs'] and not r['requetesExternes'],r
r['captures']=[]
for f in sorted((D/'captures').glob('*.png')):
 raw=f.read_bytes();w,h=struct.unpack('>II',raw[16:24]);r['captures'].append({'fichier':'captures/'+f.name,'largeur':w,'hauteur':h,'sha256':hashlib.sha256(raw).hexdigest()})
r['limites']=['Validation graphique à recueillir ; aucune validation humaine simulée.','Maquette autonome, aucun changement des composants React, de l’API ou du calcul métier.','Aucun test serveur/base/Docker, test métier ou build du frontend applicatif effectué pour cette proposition.','Le défilement vertical du document reste disponible sur les écrans plus courts ; aucun débordement horizontal ou contenu de panneau masqué.']
(D/'CONTROLES.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'cas':len(r['cas']),'captures':len(r['captures']),'erreurs':r['erreurs'],'requetesExternes':r['requetesExternes']},ensure_ascii=False))
