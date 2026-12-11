#!/usr/bin/env python3
"""Owner backup tool. Runtime values and DB snapshot are read from hidden stdin."""
import argparse,base64,datetime,hashlib,io,json,os,pathlib,secrets,struct,subprocess,sys,tarfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
from restore import MAGIC

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site-root',required=True);parser.add_argument('--repo-root',required=True);parser.add_argument('--key-file',required=True)
    args=parser.parse_args();site=pathlib.Path(args.site_root).resolve();repo=pathlib.Path(args.repo_root).resolve();keyfile=pathlib.Path(args.key_file).resolve();out=repo/'handoff/access-v2'
    if keyfile.is_relative_to(repo) or keyfile.is_relative_to(site):raise SystemExit('Password must be stored outside both repositories')
    data=json.loads(sys.stdin.readline());runtime=data['runtime'];db=data['database']
    if set(runtime)!={'GATE_PEPPER','GATE_ADMIN_HASH'}:raise SystemExit('Unexpected secret names')
    for table in ['gate_keys','gate_releases']:
        projection=db[table]['model_projection']
        if projection['truncated'] or projection['omitted_rows'] or projection['omitted_columns'] or projection['truncated_values'] or projection['next_offset'] is not None:raise SystemExit('Incomplete database snapshot')
    if keyfile.exists():password=keyfile.read_text().splitlines()[0].strip()
    else:
        password=secrets.token_urlsafe(32)
        with open(keyfile,'x') as f:os.chmod(keyfile,0o600);f.write(password+'\n')
    if len(password)<32:raise SystemExit('Password is too short')
    source_commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=site,text=True).strip()
    if subprocess.check_output(['git','status','--porcelain'],cwd=site,text=True).strip():raise SystemExit('Site source has uncommitted changes')
    deployment=json.loads((repo/'access-v2/deployment.json').read_text())
    payload=(repo/'rust-aim-replacement/dist/client.js').read_bytes();sha=hashlib.sha256(payload).hexdigest()
    if sha!=deployment['client_sha256']:raise SystemExit('Client does not match the deployed release')
    meta={'format':1,'created_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'project_id':deployment['project_id'],'url':deployment['url'],'site_source_commit':source_commit,'github_branch':'feat/server-license-gate','github_repository':'Abricos2050934/Devast-io','deployment':deployment,'client_sha256':sha,'database_rows':{k:len(v['rows']) for k,v in db.items()},'ephemeral_credentials_included':False,'public_game_access_approved':False}
    files={}
    for name in subprocess.check_output(['git','ls-files','-z'],cwd=site).decode().split('\0'):
        if not name:continue
        file=site/name
        if file.is_symlink() or '..' in pathlib.PurePosixPath(name).parts:raise SystemExit('Unsafe source path')
        files['site/'+name]=file.read_bytes()
    for name in ['RECOVERY.md','NEXT-CHAT.txt','restore.py','requirements.txt']:files[name]=(out/name).read_bytes()
    files['metadata.json']=json.dumps(meta,ensure_ascii=False,indent=2).encode()
    files['private/runtime.json']=json.dumps(runtime,indent=2).encode()
    files['private/database.json']=json.dumps(db,ensure_ascii=False,indent=2).encode()
    files['private/owner.txt']=pathlib.Path('/workspace/access-v2-owner.txt').read_bytes()
    files['payload/client.js']=payload
    files['payload/sha256.txt']=(sha+'  client.js\n').encode()
    files['.gitignore']=b'private/\npayload/\n.env*\n*.secret*\n'
    for name in ['production-check.json']:files['verification/'+name]=(repo/'access-v2'/name).read_bytes()
    buffer=io.BytesIO()
    with tarfile.open(fileobj=buffer,mode='w:gz') as tar:
        for name,value in files.items():
            entry=tarfile.TarInfo(name);entry.size=len(value);entry.mode=0o600;tar.addfile(entry,io.BytesIO(value))
    salt=secrets.token_bytes(16);nonce=secrets.token_bytes(12)
    header=json.dumps({'version':1,'cipher':'AES-256-GCM','kdf':'scrypt','n':65536,'r':8,'p':1,'salt':base64.b64encode(salt).decode(),'nonce':base64.b64encode(nonce).decode()},sort_keys=True,separators=(',',':')).encode()
    aad=MAGIC+struct.pack('>I',len(header))+header
    key=Scrypt(salt=salt,length=32,n=65536,r=8,p=1).derive(password.encode())
    encrypted=aad+AESGCM(key).encrypt(nonce,buffer.getvalue(),aad)
    target=out/'capsule.dvlt';target.write_bytes(encrypted)
    public={'format':1,'cipher':'AES-256-GCM','kdf':'scrypt','files':len(files),'encrypted_bytes':len(encrypted),'encrypted_sha256':hashlib.sha256(encrypted).hexdigest(),'created_utc':meta['created_utc'],'site_source_commit':source_commit,'project_id':meta['project_id'],'password_in_repository':False}
    (out/'archive-info.json').write_text(json.dumps(public,indent=2)+'\n')
    print(json.dumps({'capsule':str(target),'files':len(files),'encrypted_bytes':len(encrypted),'password_file':str(keyfile)}))
if __name__=='__main__':main()
