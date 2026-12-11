import base64,io,json,pathlib,struct,tarfile,tempfile,unittest
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
from restore import MAGIC,open_capsule,extract_new

def fixture(plaintext=b'fixture'):
    salt=b'0123456789abcdef';nonce=b'0123456789ab';password='test-password-only-never-a-live-password'
    h=json.dumps({'version':1,'cipher':'AES-256-GCM','kdf':'scrypt','n':65536,'r':8,'p':1,'salt':base64.b64encode(salt).decode(),'nonce':base64.b64encode(nonce).decode()}).encode()
    aad=MAGIC+struct.pack('>I',len(h))+h
    key=Scrypt(salt=salt,length=32,n=65536,r=8,p=1).derive(password.encode())
    return aad+AESGCM(key).encrypt(nonce,plaintext,aad),password

class RestoreTests(unittest.TestCase):
    def test_roundtrip(self):
        data,password=fixture();self.assertEqual(open_capsule(data,password),b'fixture')
    def test_wrong_password_and_changed_ciphertext_rejected(self):
        data,password=fixture()
        for altered,key in [(data,'wrong'),(data[:-1]+bytes([data[-1]^1]),password)]:
            with self.assertRaises(Exception):open_capsule(altered,key)
    def test_traversal_and_links_rejected_before_output_created(self):
        for name,kind in [('../leak',tarfile.REGTYPE),('/absolute',tarfile.REGTYPE),('..\\windows',tarfile.REGTYPE),('C:drive',tarfile.REGTYPE),('link',tarfile.SYMTYPE)]:
            buf=io.BytesIO()
            with tarfile.open(fileobj=buf,mode='w:gz') as tar:
                item=tarfile.TarInfo(name);item.type=kind;item.linkname='/tmp/target';tar.addfile(item)
            with tempfile.TemporaryDirectory() as temp:
                target=pathlib.Path(temp)/'new'
                with self.assertRaises(ValueError):extract_new(buf.getvalue(),target)
                self.assertFalse(target.exists())
    def test_never_overwrites_existing_directory(self):
        with tempfile.TemporaryDirectory() as temp:
            with self.assertRaises(ValueError):extract_new(b'irrelevant',temp)
if __name__=='__main__':unittest.main()
