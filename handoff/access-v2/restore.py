#!/usr/bin/env python3
"""Decrypt an authenticated Access V2 capsule and extract into a NEW directory."""
import argparse,base64,getpass,io,json,os,pathlib,struct,tarfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
MAGIC=b'DVACCESS1\n'
LIMIT=32*1024*1024

def open_capsule(data,password):
    if len(data)>LIMIT or not data.startswith(MAGIC) or len(data)<len(MAGIC)+4:raise ValueError('Unsupported capsule')
    end=len(MAGIC)+4
    length=struct.unpack('>I',data[len(MAGIC):end])[0]
    if not 1<=length<=2048 or len(data)<end+length+16:raise ValueError('Invalid capsule header')
    aad=data[:end+length]; h=json.loads(data[end:end+length])
    if h.get('version')!=1 or h.get('cipher')!='AES-256-GCM' or h.get('kdf')!='scrypt':raise ValueError('Unsupported encryption')
    if (h.get('n'),h.get('r'),h.get('p'))!=(65536,8,1):raise ValueError('Unsupported KDF parameters')
    salt=base64.b64decode(h['salt'],validate=True); nonce=base64.b64decode(h['nonce'],validate=True)
    if len(salt)!=16 or len(nonce)!=12:raise ValueError('Invalid salt or nonce')
    key=Scrypt(salt=salt,length=32,n=h['n'],r=h['r'],p=h['p']).derive(password.encode())
    return AESGCM(key).decrypt(nonce,data[end+length:],aad)

def extract_new(archive,target):
    target=pathlib.Path(target).absolute()
    if target.exists():raise ValueError('Output directory already exists; choose a NEW directory')
    with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz') as tar:
        members=tar.getmembers();total=0;names=set()
        for member in members:
            path=pathlib.PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts or '\\' in member.name or ':' in member.name or not member.isfile() or member.name in names:raise ValueError('Unsafe archive entry')
            total+=member.size;names.add(member.name)
            if total>LIMIT:raise ValueError('Expanded archive too large')
        target.mkdir(parents=True,mode=0o700)
        for member in members:
            path=target.joinpath(*pathlib.PurePosixPath(member.name).parts)
            path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
            with open(path,'xb') as out:
                os.chmod(path,0o600);out.write(tar.extractfile(member).read())
    return target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('capsule');parser.add_argument('output');parser.add_argument('--key-file',help='Private password file; never commit it')
    args=parser.parse_args()
    password=pathlib.Path(args.key_file).read_text().splitlines()[0].strip() if args.key_file else getpass.getpass('Capsule password: ')
    try:
        archive=open_capsule(pathlib.Path(args.capsule).read_bytes(),password)
        target=extract_new(archive,args.output)
    except Exception:
        raise SystemExit('Restore failed: wrong password, damaged capsule, unsafe archive or existing output directory.')
    print('Restored into '+str(target))
if __name__=='__main__':main()
