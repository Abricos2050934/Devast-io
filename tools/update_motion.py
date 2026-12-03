"""Build and publish the animation pack for the current official game script."""
import argparse
from io import BytesIO
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import urlsplit
import zipfile

import publish_update as publisher
import update_client as updater

ROOT = Path(__file__).resolve().parents[1]
LOADER = 'Devast-io-Motion-Auto-Update.json'
BRANCH = 'motion-updates'


def once(output, publish):
    config = updater.load_config(ROOT / 'auto-update.json')
    state = ROOT / config['state_dir'] / 'motion'
    with updater.locked(state), tempfile.TemporaryDirectory(prefix='motion-update-') as temp:
        work = Path(temp)
        fetch = updater.Fetcher(config, state)
        home = config['page_url']
        candidates = updater.discover(fetch(home, config['max_html_bytes']), home, config)
        urls = [url for url in candidates if re.fullmatch(r'/js/[A-Za-z0-9]{16,}\.js', urlsplit(url).path)]
        if len(urls) != 1:
            raise updater.UpdateError('Expected one versioned game script')
        url = urls[0]
        source = fetch(url, config['max_script_bytes'])
        (work / 'native.js').write_bytes(source)
        subprocess.run(['node', 'tools/build_motion_update.cjs', str(work / 'native.js'),
                        url, str(work / 'current.json')], cwd=ROOT, check=True)
        subprocess.run(['node', 'tools/motion_auto_loader.cjs', str(work / LOADER)], cwd=ROOT, check=True)

        def check_source():
            updater.check_source(config, url, updater.digest(source), fetch, candidates)

        check_source()
        loader = (work / LOADER).read_bytes()
        buffer = BytesIO()
        with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as archive:
            info = zipfile.ZipInfo(LOADER)
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info, loader)
        files = {LOADER: loader, LOADER.replace('.json', '.zip'): buffer.getvalue(),
                 'current.json': (work / 'current.json').read_bytes()}
        # The manifest is the local release pointer and is written last.
        for name, data in files.items():
            updater.atomic(output / name, data)
        if publish:
            print(publisher.publish(ROOT, files, branch=BRANCH, before_push=check_source))
        print(f'Motion update verified for {url}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist/motion-auto-update')
    parser.add_argument('--publish', action='store_true')
    args = parser.parse_args()
    once(args.output, args.publish)
