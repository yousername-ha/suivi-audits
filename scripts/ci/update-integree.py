"""Recette Docker réelle, dans une copie privée : API administrative -> sauvegarde -> migration -> santé ->
remplacement de l'exécutant, frontal inchangé (même empreinte) ; puis échec injecté -> restauration réelle ; puis frontal
réellement mis à jour (image web cible dont le frontal diffère, ADR 0103). Les publications locales de recette remplacent
uniquement le téléchargement/signature (contrat de vérification testé séparément). Aucun push/tag distant.

Les images locales sont désignées, comme par l'exécutant, par leur empreinte de dépôt : le magasin d'images containerd (celui
du runner) en donne une aux images construites localement. L'exécutant de la cible, qui met à jour le frontal, est le code de
production de l'image updater, sans aucun contournement.
"""
import base64
import contextlib
from http.client import HTTPException
import hashlib
import hmac
import http.cookiejar
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import ssl
import subprocess
import tempfile
import threading
import time
import urllib.request
import uuid
from unittest.mock import patch

ROOT = Path.cwd()
BASE_ENV = dict(os.environ)
BASE_ENV.pop('APP_VERSION', None)
BASE_ENV['PWD'] = str(ROOT)
IMAGE = 'ghcr.io/yousername-ha/suivi-audits-'


def run(args, cwd=ROOT, env=None, timeout=300):
    return subprocess.check_output(args, cwd=cwd, env={**BASE_ENV, **(env or {}), 'PWD':str(cwd)}, stderr=subprocess.PIPE, timeout=timeout).decode()


def compose(*args, cwd=ROOT, **kwargs):
    return run(['docker','compose',*args],cwd=cwd,**kwargs)


def wait_health(cwd):
    for _ in range(100):
        with contextlib.suppress(Exception):
            payload=json.loads(compose('exec','-T','app','node','-e',"fetch('http://127.0.0.1:8080/api/health/ready').then(r=>r.text()).then(console.log)",cwd=cwd))
            if payload.get('pret') is True: return
        time.sleep(2)
    raise AssertionError('Service non prêt')


work=Path(tempfile.mkdtemp(prefix='suivi-update-recette-',dir=os.environ.get('RUNNER_TEMP','/tmp')))
repo=work/'repo'
run(['git','clone','--no-hardlinks',str(ROOT),str(repo)])
shutil.copy(ROOT/'.env',repo/'.env')
shutil.copytree(ROOT/'certs',repo/'certs',dirs_exist_ok=True)
run(['git','config','user.name','Recette locale'],cwd=repo)
run(['git','config','user.email','recette@example.invalid'],cwd=repo)
original_env=(repo/'.env').read_text()
original_images={c:run(['docker','inspect','-f','{{.Id}}',IMAGE+c+':ci']).strip() for c in ('api','web','updater')}
def change_version(v):
    text=re.sub(r'^APP_VERSION=.*$',f'APP_VERSION={v}',original_env,flags=re.M)
    text+='\nGATEWAY_VERSION=ci\n'
    (repo/'.env').write_text(text)
change_version('98.0.0')
base_ref=run(['git','rev-parse','HEAD'],cwd=repo).strip()
run(['git','tag','v98.0.0'],cwd=repo)
for component in ('api','web','updater'):
    run(['docker','tag',IMAGE+component+':ci',IMAGE+component+':98.0.0'])
(repo/'apps/api/migrations/016_recette_update.sql').write_text('CREATE TABLE recette_update_temoin(id integer PRIMARY KEY); INSERT INTO recette_update_temoin VALUES (1);\n')
run(['git','add','apps/api/migrations/016_recette_update.sql'],cwd=repo)
run(['git','commit','-m','Fixture privée : témoin de migration'],cwd=repo)
run(['git','tag','v99.0.0'],cwd=repo)
(work/'Dockerfile').write_text('FROM '+IMAGE+'api:ci\nCOPY --chmod=0444 016_recette_update.sql /app/apps/api/migrations/016_recette_update.sql\n')
shutil.copy(repo/'apps/api/migrations/016_recette_update.sql',work/'016_recette_update.sql')
run(['docker','build','-t',IMAGE+'api:99.0.0',str(work)])
for component in ('web','updater'): run(['docker','tag',IMAGE+component+':ci',IMAGE+component+':99.0.0'])
run(['git','checkout','--detach',base_ref],cwd=repo)
compose('stop','updater')
compose('up','-d','db','app','web',cwd=repo)
wait_health(repo)
# Compte fictif supplémentaire, créé uniquement dans cette pile CI. Aucun compte existant n'est modifié.
js="""import crypto from 'node:crypto'; import {createServices} from './dist/services.js'; import {loadConfig} from './dist/config.js'; import {createLogger} from './dist/log.js'; import {methodTemplate,evaluateMethod} from '@suivi/shared';
const svc=createServices(loadConfig(),createLogger('silent')); const key=crypto.randomBytes(20);
// Empreinte poivrée par le service (ADR 0072) : une empreinte non poivrée écrite en base est refusée à la connexion.
const id=svc.motsDePasse.nouvelId();
const u=await svc.db.one('INSERT INTO users(id,username,display_name,password_hash,must_change_password) VALUES ($1,$2,$3,$4,false) RETURNING id',[id,'recette_update','Recette mise à jour',await svc.motsDePasse.hacher(id,'Recette-Update-2026!')]);
await svc.db.q('INSERT INTO user_roles(user_id,role_id) VALUES ($1,$2)',[u.id,'administrateur']);
await svc.db.q('UPDATE users SET totp_secret=$2,totp_enabled=true WHERE id=$1',[u.id,svc.vault.sealSmall(key,'totp:'+u.id)]);
const smsi='00000000-0000-4000-8000-000000000001', methodId=crypto.randomUUID(), definition=methodTemplate('custom');
await svc.db.tx(async c=>{
 const published=(await c.query('INSERT INTO grc_method_versions(method_id,smsi_id,version,definition,reason,created_by) VALUES($1,$2,1,$3,$4,$5) RETURNING id',[methodId,smsi,definition,'Recette de conservation pendant la mise à jour','recette_update'])).rows[0];
 const risk=await svc.grc.insert(c,smsi,'risk','Risque témoin de conservation',{description:'Donnée fictive de recette',code:'UPDATE-QA',ownerId:u.id,methodId,methodVersion:1,domain:'information',entity:'Recette',scope:'CI',strategy:'reduce',acceptanceReason:'',reviewAt:'2099-01-01',stages:{}},{username:'recette_update'},'');
 const task=await svc.grc.insert(c,smsi,'action','Action témoin de conservation',{description:'Donnée fictive de recette',status:'todo',ownerId:u.id,startAt:null,dueAt:null,priority:'normal',category:'action',justification:'',reminderDays:7,dependencies:[]},{username:'recette_update'},'');
 await c.query("INSERT INTO grc_links(smsi_id,source_id,source_ref,target_ref,type,note,created_by) VALUES($1,$2,$3,$4,'treats','Lien témoin','recette_update')",[smsi,task.id,'object:'+task.id,'object:'+risk.id]);
 const rating={dimensions:{severity:'impact_1'},likelihood:'likelihood_1',level:'low',inputs:{}};
 await c.query('INSERT INTO grc_risk_evaluations(risk_id,smsi_id,method_version_id,revision,risk_snapshot,ratings,result,rationale,decision,request_id,user_id,created_by) VALUES($1,$2,$3,1,$4,$5,$6,$7,$8,$9,$10,$11)',[risk.id,smsi,published.id,risk,{gross:rating,residual:rating},{gross:evaluateMethod(definition,rating),residual:evaluateMethod(definition,rating)},'Justification conservée pendant mise à jour et retour arrière','draft',crypto.randomUUID(),u.id,'recette_update']);
},'recette_update');
console.log(JSON.stringify({key:key.toString('base64')})); await svc.db.end();"""
secret=base64.b64decode(json.loads(compose('exec','-T','app','node','--input-type=module','-e',js,cwd=repo))['key'])
compose('cp','gateway:/data/caddy/pki/authorities/local/root.crt',str(work/'root.crt'))
context=ssl.create_default_context(cafile=str(work/'root.crt'))
jar=http.cookiejar.CookieJar()
http=urllib.request.build_opener(urllib.request.HTTPSHandler(context=context),urllib.request.HTTPCookieProcessor(jar))
csrf=''
def call(method,path,data=None):
    req=urllib.request.Request('https://localhost'+path,data=json.dumps(data).encode() if data is not None else None,method=method,headers={'Origin':'https://localhost','Content-Type':'application/json','X-CSRF-Token':csrf,'X-Forwarded-For':'203.0.113.10'})
    with http.open(req,timeout=10) as r: return json.loads(r.read())
def totp(step):
    raw=hmac.new(secret,step.to_bytes(8,'big'),hashlib.sha1).digest(); offset=raw[-1]&15
    return str((int.from_bytes(raw[offset:offset+4],'big')&0x7fffffff)%1000000).zfill(6)
used=[0]
def next_code():
    # Anti-rejeu : chaque code utilisé (connexion, installation) doit porter un pas strictement supérieur au précédent.
    step=max(int(time.time()//30)-1,used[0]+1)
    if step>int(time.time()//30)+1: time.sleep(31); step=max(int(time.time()//30)-1,used[0]+1)
    used[0]=step
    return totp(step)
def connexion():
    global csrf
    jar.clear()
    call('POST','/api/auth/login',{'username':'recette_update','password':'Recette-Update-2026!'})
    csrf=call('GET','/api/auth/me')['csrf']
    call('POST','/api/auth/mfa',{'code':next_code()})
    csrf=call('GET','/api/auth/me')['csrf']
connexion()
# Flux « mises-a-jour » fermé par défaut (ADR 0097) : l'administrateur l'ouvre, comme depuis la carte « Flux vers l'extérieur ».
assert call('PUT','/api/admin/flux-externes/mises-a-jour',{'ouvert':True,'confirmation':True})['ouvert'] is True
before=json.loads(compose('exec','-T','app','suivi','controle-donnees',cwd=repo))
def donnees_snapshot():
    return json.loads(compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',"SELECT jsonb_build_object('business',(SELECT jsonb_agg(to_jsonb(b) ORDER BY version) FROM business_policy_versions b),'smsis',(SELECT jsonb_agg(to_jsonb(s) ORDER BY id) FROM grc_smsis s),'objects',(SELECT jsonb_agg(to_jsonb(o) ORDER BY id) FROM grc_objects o),'methods',(SELECT jsonb_agg(to_jsonb(m) ORDER BY id) FROM grc_method_versions m),'evaluations',(SELECT jsonb_agg(to_jsonb(e) ORDER BY id) FROM grc_risk_evaluations e),'links',(SELECT jsonb_agg(to_jsonb(l) ORDER BY id) FROM grc_links l),'objectVersions',(SELECT jsonb_agg(to_jsonb(v) ORDER BY id) FROM grc_object_versions v))::text",cwd=repo))
before_environment=donnees_snapshot()
data=Path(re.search(r'^DATA_DIR=(.*)$',original_env,re.M).group(1).strip('"\'')) if re.search(r'^DATA_DIR=(.*)$',original_env,re.M) else Path('/srv/suivi-audits/donnees')
spec=importlib.util.spec_from_file_location('update_worker',repo/'scripts/update-worker.py'); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
os.environ.update(REPO=str(repo),DATA_DIR=str(data),PWD=str(repo));os.environ.pop('APP_VERSION',None)
# L'exécutant met à jour le frontal avec l'image web de ce nom (ADR 0103) : celui des images de la recette.
assert m.FRONTAL_IMAGE==IMAGE+'web'
class Fixture(m.Worker):
    def check(self): self.publish(available='99.0.0',notes='https://github.com/yousername-ha/suivi-audits/releases/tag/v99.0.0',checkedAt=m.now(),checking=False,checkError=False)
    def signatures(self,target):
        # Ni git fetch, ni téléchargement, ni cosign, ni SBOM. Chaque image est désignée comme le fait l'exécutant : empreinte de
        # dépôt lue sur l'étiquette locale, même sélection. L'exécutant de la cible lit alors l'empreinte du frontal dans l'image
        # web épinglée et vérifie que l'étiquette du frontal la désigne, sans contournement.
        for c in ('api','web','updater'):
            prefix=IMAGE+c+'@sha256:'
            digests=json.loads(run(['docker','image','inspect','--format','{{json .RepoDigests}}',IMAGE+c+':'+target]))
            digest=next((d for d in digests if d.startswith(prefix) and re.fullmatch(r'[a-f0-9]{64}',d[len(prefix):])),None)
            assert digest, f'{c}:{target} sans empreinte de dépôt locale : magasin d’images containerd requis pour cette recette'
            self.job.setdefault('images',{})[c]=digest
        m.atomic(self.private/'active.json',self.job)

observations=[]; errors=[]; stop=threading.Event()
def monitor():
    while not stop.is_set():
        debut=time.monotonic()
        try:
            with urllib.request.urlopen('https://localhost/update/status.json',context=context,timeout=5) as r: state=json.loads(r.read())
            if state['maintenance']:
                with urllib.request.urlopen(urllib.request.Request('https://localhost/',headers={'Accept':'text/html'}),context=context,timeout=5) as r:
                    html=r.read().decode()
                    if 'maintenance-card' in html:
                        assert '/update/maintenance.js' in html
                    else:
                        # Les deux lectures peuvent encadrer l'ouverture/la fermeture du marqueur atomique.
                        # Une transition est acceptable uniquement vers l'interface et un service réellement sain.
                        assert 'id="root"' in html
                        with urllib.request.urlopen('https://localhost/healthz',context=context,timeout=5) as health:
                            assert health.status==200 and health.read().strip()==b'ok'
                for asset in ('maintenance.js','maintenance.css'):
                    with urllib.request.urlopen('https://localhost/update/'+asset,context=context,timeout=5) as r: assert r.status==200 and r.read()
                observations.append(state['phase'])
        except Exception as e: errors.append((debut,time.monotonic(),e))
        stop.wait(.4)
# Indicateur « coupure » de l'état publié (ADR 0103), relevé sur l'hôte toutes les 50 ms, indépendamment du frontal : chaque
# changement est noté avec son instant. La coupure, annoncée avant la recréation du frontal et retirée après sa vérification,
# dure au moins le temps de « docker compose up » : elle ne peut pas échapper à ce relevé.
coupures=[(time.monotonic(),False)]
def relever_coupure():
    while not stop.is_set():
        etat=m.read(data/'etat/updates/status.json',None)
        if isinstance(etat,dict) and (etat.get('coupure') is True)!=coupures[-1][1]: coupures.append((time.monotonic(),etat.get('coupure') is True))
        stop.wait(.05)
def pendant_coupure(debut,fin,marge=2.0):
    """Lectures [debut, fin] chevauchant une coupure annoncée (changements alternés, relevés ci-dessus), à 2 s près après son
    retrait (relevé toutes les 50 ms)."""
    ouverture=None
    for t,v in coupures:
        if v: ouverture=t
        elif ouverture is not None:
            if ouverture<=fin and debut<=t+marge: return True
            ouverture=None
    return ouverture is not None and ouverture<=fin
def noms(erreurs): return [type(e).__name__+': '+str(e)[:120] for _,_,e in erreurs]
thread=threading.Thread(target=monitor,daemon=True);thread.start()
releve=threading.Thread(target=relever_coupure,daemon=True);releve.start()
def attendre_reprise(identifiant):
    """Le successeur (exécutant de la cible, image updater) termine l'opération après la relève.

    L'exécutant publie l'état « success » puis écrit le reçu : les deux sont attendus, sinon la lecture du reçu peut le devancer."""
    recu=data/'etat/recus-mises-a-jour'/f'{identifiant}.json'
    for _ in range(100):
        state=m.read(data/'etat/updates/status.json',{})
        if state.get('id')==identifiant and state.get('status')=='success' and state.get('installed')=='99.0.0' and not state.get('maintenance') and recu.exists(): return state
        time.sleep(2)
    raise AssertionError('Reprise par le nouvel exécutant non terminée')
def gateway_version(): return re.search(r'^GATEWAY_VERSION=(.*)$',(repo/'.env').read_text(),re.M).group(1)
def journal(identifiant): return (data/'reprise-updates'/f'{identifiant}.log').read_text()
def empreinte_frontal(image):
    return run(['docker','run','--rm','--pull','never','--network','none','--cap-drop','ALL','--read-only','--entrypoint','cat',image,m.FRONTAL_EMPREINTE]).strip()
def certificat_servi(): return ssl.get_server_certificate(('localhost',443))
FIN='Mise à jour installée et vérifiée. Votre espace est prêt.'
gateway=compose('ps','-q','gateway').strip()
original_popen=subprocess.Popen
forced=False
def local_popen(args,*a,**kwargs):
    if isinstance(args,list) and len(args)>1 and str(args[1]).endswith('/scripts/mettre-a-jour.sh'):
        args=[*args,'--images-locales']
        if forced: kwargs['env']={**kwargs['env'],'SUIVI_TEST_ECHEC_SANTE':'1'}
    return original_popen(args,*a,**kwargs)
try:
    worker=Fixture();worker.reconcile();worker.check();worker.publish(ready=True,status='idle',maintenance=False)
    requested=call('POST','/api/admin/updates/install',{'requestId':str(uuid.uuid4()),'version':'99.0.0','confirm':'METTRE À JOUR','code':next_code()})
    audited_ip=compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',f"SELECT host(ip) FROM audit_log WHERE action='update.install.requested' AND target='{requested['id']}' ORDER BY id DESC LIMIT 1",cwd=repo).strip()
    gateway_networks=json.loads(run(['docker','inspect','-f','{{json .NetworkSettings.Networks}}',gateway]))
    assert audited_ip and audited_ip not in ['203.0.113.10',*[n['IPAddress'] for n in gateway_networks.values()]]
    claimed=json.loads(worker.cli('update-claim'));assert claimed['id']==requested['id']
    with patch.object(m.subprocess,'Popen',side_effect=local_popen): worker.locked_operation(lambda:worker.install(claimed))
    state=attendre_reprise(requested['id'])
    # ADR 0061 : frise horodatée publique et reçu structuré, servi par l'API à l'administrateur.
    assert [e['phase'] for e in state['etapes']][:1]==['preparing'] and state['etapes'][-1]['phase']=='complete', state['etapes']
    receipt=json.loads((data/'etat/recus-mises-a-jour'/f"{requested['id']}.json").read_text())
    assert receipt['statut']=='success' and receipt['vers']=='99.0.0' and receipt['controles']['apres'] is True, receipt
    assert receipt['sauvegarde'] and receipt['sauvegarde']['fichier'].endswith('.tar.age'), receipt
    assert 'previousEnv' not in json.dumps(receipt) and str(data) not in json.dumps(receipt)
    assert any(r['id']==requested['id'] for r in call('GET','/api/admin/updates/receipts'))
    # ADR 0103, empreintes identiques (web:99.0.0 = web:ci) : l'exécutant de la cible a lu l'empreinte dans l'image web
    # épinglée et n'a pas touché au frontal. Ni recréation, ni GATEWAY_VERSION modifiée, ni coupure, ni avertissement.
    assert compose('ps','-q','gateway').strip()==gateway
    assert gateway_version()=='ci'
    assert state['message']==FIN and receipt['message']==FIN, (state['message'],receipt['message'])
    assert 'Frontal : inchangé, même empreinte que l’image de la version 99.0.0' in journal(requested['id'])
    assert state['coupure'] is False and not any(v for _,v in coupures), coupures
    updater=compose('ps','-q','updater',cwd=repo).strip()
    assert run(['docker','inspect','-f','{{.Config.Image}}',updater]).strip().endswith(':99.0.0')
    assert json.loads(compose('exec','-T','app','suivi','controle-donnees',cwd=repo))==before
    assert donnees_snapshot()==before_environment
    assert compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc','SELECT count(*) FROM recette_update_temoin',cwd=repo).strip()=='1'
    assert compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',f"SELECT status FROM update_jobs WHERE id='{requested['id']}'",cwd=repo).strip()=='success'
    print('Mise à jour API 98 -> 99 : sauvegarde chiffrée, migration réelle, données identiques, exécutant remplacé, frontal inchangé (même empreinte, sans coupure).')
    # Revenir à la base de la fixture avec la sauvegarde précédente, puis injecter un échec après migration.
    compose('stop','updater',cwd=repo)
    private=m.read(data/'reprise-updates/progress.json');backup=private['backup'];assert backup.endswith('.tar.age')
    run(['git','checkout','--detach',base_ref],cwd=repo);change_version('98.0.0')
    compose('up','-d','db','app','web',cwd=repo);wait_health(repo)
    run(['bash',str(repo/'scripts/restore.sh'),backup],cwd=repo,timeout=1800,env={'SUIVI_MAJ_WEB':'1','RESTAURER_SANS_CONFIRMATION':'1'})
    wait_health(repo)
    connexion()
    # La sauvegarde restaurée date d'après l'ouverture du flux : il reste ouvert (demande idempotente).
    assert call('PUT','/api/admin/flux-externes/mises-a-jour',{'ouvert':True,'confirmation':True})['ouvert'] is True
    assert json.loads(compose('exec','-T','app','suivi','controle-donnees',cwd=repo))==before
    worker=Fixture();worker.reconcile();worker.check();worker.publish(ready=True,status='idle',maintenance=False)
    requested=call('POST','/api/admin/updates/install',{'requestId':str(uuid.uuid4()),'version':'99.0.0','confirm':'METTRE À JOUR','code':next_code()})
    claimed=json.loads(worker.cli('update-claim'));assert claimed['id']==requested['id']
    forced=True
    with patch.object(m.subprocess,'Popen',side_effect=local_popen):worker.locked_operation(lambda:worker.install(claimed))
    assert worker.state['status']=='rolled_back' and not worker.state['maintenance']
    assert worker.state['installed']=='98.0.0'
    assert donnees_snapshot()==before_environment
    assert compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',f"SELECT status FROM update_jobs WHERE id='{requested['id']}'",cwd=repo).strip()=='rolled_back'
    assert json.loads(compose('exec','-T','app','suivi','controle-donnees',cwd=repo))==before
    assert compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',"SELECT to_regclass('recette_update_temoin') IS NULL",cwd=repo).strip()=='t'
    assert compose('ps','-q','gateway').strip()==gateway
    assert {'backup','installing','verifying'}.intersection(observations) and len(observations)>5
    assert not errors, noms(errors)
    assert not any(v for _,v in coupures), coupures
    print('Échec après migration : restauration réelle PostgreSQL/secrets/documents, retour 98 vérifié, maintenance accessible en continu.')
    # ADR 0103, frontal réellement mis à jour : nouvelle installation de la 99.0.0 depuis la 98.0.0 restaurée, avec une image web
    # dont le frontal diffère de celui en service par un fichier de la page de maintenance. Empreinte recalculée par le script
    # même de l'image web (docker/empreinte-frontal.sh), monté comme dans docker/web.Dockerfile.
    frontal=work/'frontal';frontal.mkdir()
    jeton='recette-frontal-'+uuid.uuid4().hex
    (frontal/'recette-frontal.txt').write_text(jeton+'\n')
    shutil.copy(ROOT/'docker/empreinte-frontal.sh',frontal/'empreinte-frontal.sh')
    # Même image de base que docker/web.Dockerfile (CADDY_IMAGE, ADR 0103 addendum), passée au calcul comme dans l'image web.
    caddy_image=re.search(r'^ARG CADDY_IMAGE=(\S+)$',(ROOT/'docker/web.Dockerfile').read_text(),re.M).group(1)
    calcul='ARG CADDY_IMAGE\nRUN --mount=type=bind,source=empreinte-frontal.sh,target=/tmp/empreinte-frontal.sh SUIVI_IMAGE_DE_BASE="$CADDY_IMAGE" sh /tmp/empreinte-frontal.sh\n'
    # Mêmes fichiers et même image de base recalculés : même empreinte que l'image construite par la CI (calcul reproductible,
    # sans date).
    (frontal/'Dockerfile.identique').write_text('FROM '+IMAGE+'web:ci\nUSER root\n'+calcul+'USER caddy\n')
    run(['docker','build','--build-arg','CADDY_IMAGE='+caddy_image,'-f',str(frontal/'Dockerfile.identique'),'-t','suivi-recette/frontal-identique:local',str(frontal)])
    empreinte_ci=empreinte_frontal(IMAGE+'web:ci')
    assert empreinte_frontal('suivi-recette/frontal-identique:local')==empreinte_ci
    run(['docker','image','rm','suivi-recette/frontal-identique:local'])
    (frontal/'Dockerfile').write_text('FROM '+IMAGE+'web:ci\nUSER root\nCOPY --chmod=0444 recette-frontal.txt /maintenance/recette-frontal.txt\n'+calcul+'USER caddy\n')
    run(['docker','build','--build-arg','CADDY_IMAGE='+caddy_image,'-t',IMAGE+'web:99.0.0',str(frontal)])
    empreinte_cible=empreinte_frontal(IMAGE+'web:99.0.0')
    assert re.fullmatch(r'[a-f0-9]{64}',empreinte_cible) and empreinte_cible!=empreinte_ci
    def fichier_ajoute():
        with urllib.request.urlopen('https://localhost/update/recette-frontal.txt',context=context,timeout=5) as r: return r.status,r.read().decode()
    assert fichier_ajoute()[1].strip()!=jeton
    certificat=certificat_servi()
    debut_passage=time.monotonic()
    connexion()
    worker=Fixture();worker.reconcile();worker.check();worker.publish(ready=True,status='idle',maintenance=False)
    requested=call('POST','/api/admin/updates/install',{'requestId':str(uuid.uuid4()),'version':'99.0.0','confirm':'METTRE À JOUR','code':next_code()})
    claimed=json.loads(worker.cli('update-claim'));assert claimed['id']==requested['id']
    forced=False
    with patch.object(m.subprocess,'Popen',side_effect=local_popen): worker.locked_operation(lambda:worker.install(claimed))
    state=attendre_reprise(requested['id'])
    receipt=json.loads((data/'etat/recus-mises-a-jour'/f"{requested['id']}.json").read_text())
    assert receipt['statut']=='success' and receipt['vers']=='99.0.0' and receipt['controles']['apres'] is True, receipt
    assert state['message']==FIN and receipt['message']==FIN, (state['message'],receipt['message'])
    assert 'Frontal : mis à jour de ci à 99.0.0 ; configuration validée, même certificat servi, frontal vérifié.' in journal(requested['id'])
    # Frontal recréé avec la nouvelle image : nouveau conteneur, GATEWAY_VERSION passée à la cible, empreinte de la cible en
    # service, fichier ajouté servi par le frontal, même certificat qu'avant.
    nouveau=compose('ps','-q','gateway').strip()
    assert nouveau and nouveau!=gateway
    assert run(['docker','inspect','-f','{{.Config.Image}}',nouveau]).strip()==IMAGE+'web:99.0.0'
    assert gateway_version()=='99.0.0'
    assert compose('exec','-T','gateway','cat',m.FRONTAL_EMPREINTE).strip()==empreinte_cible
    assert fichier_ajoute()==(200,jeton+'\n')
    assert certificat_servi()==certificat
    # Coupure annoncée pendant la recréation, retirée à la fin ; pages de suivi interrompues seulement pendant la coupure.
    assert any(v for t,v in coupures if t>=debut_passage), coupures
    assert coupures[-1][1] is False and state['coupure'] is False, coupures
    assert all(isinstance(e,(OSError,HTTPException)) and pendant_coupure(d,f) for d,f,e in errors), (noms(errors),coupures)
    assert json.loads(compose('exec','-T','app','suivi','controle-donnees',cwd=repo))==before
    assert compose('exec','-T','-u','postgres','db','psql','-d','suivi','-Atc',f"SELECT status FROM update_jobs WHERE id='{requested['id']}'",cwd=repo).strip()=='success'
    duree=sum(f-d for (d,v),(f,_) in zip(coupures,coupures[1:]) if v and d>=debut_passage)
    print(f'Frontal mis à jour : empreinte différente, configuration validée, frontal recréé avec le même certificat, coupure annoncée {duree:.1f} s puis retirée ({len(errors)} lecture(s) de la page interrompue(s), toutes pendant la coupure).')
finally:
    stop.set();thread.join(timeout=10);releve.join(timeout=10)
    compose('stop','updater',cwd=repo)
    # Revenir à la pile originale de CI sans modifier son checkout ni sa branche.
    (repo/'.env').write_text(original_env)
    for component,image in original_images.items(): run(['docker','tag',image,IMAGE+component+':ci'])
    # Frontal compris : recréé avec l'image d'origine s'il a été mis à jour par la recette (inchangé sinon).
    compose('up','-d','db','app','web','gateway','updater')
    wait_health(ROOT)
    shutil.rmtree(work)
