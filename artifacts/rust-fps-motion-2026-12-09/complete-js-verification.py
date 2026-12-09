"""Resume only the timed-out npm stage; retain matching port/browser proofs."""
import sys, os, re, json, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
import update_client as u
import publish_update as p
out=ROOT/'dist/auto-update';work=ROOT/'.updater/failed-latest'
with u.locked(ROOT/'.updater'):
    fingerprint=u.fingerprint(ROOT)
    contract=u.read_json(ROOT/'mod/contract.json')
    body=(work/'game.modded.js').read_bytes();sha=u.digest(body)
    port=u.read_json(work/'port-report.json');source=u.read_json(work/'source.json')
    assert port['output_sha256']==sha and port['raw_sha256']==u.digest((work/'raw.js').read_bytes())
    browsers={}
    for browser in contract['required_browsers']:
        report=u.read_json(work/('validation-'+browser+'.json'))
        assert report['status']=='passed' and report['output_sha256']==sha and report['page_errors']==[]
        assert report['mod_contract']==contract
        browsers[browser]=report
    candidate_log=(work/'candidate-tests.log').read_text()
    assert re.search(r'(?:\u2139|#) fail 0',candidate_log)
    original=(work/'regression.log').read_text(errors='replace')
    assert 'ℹ fail 3' in original and 'ℹ pass 434' in original and 'Ran 97 tests' in original
    assert "Cannot find module '../private-updates/issue-key.cjs'" in original
    assert "lstat 'published-mod'" in original
    print('Retrying only the failed suites after restoring tracked fixture directories',flush=True)
    u.run(['node','--test','tests/private-updates.test.cjs','tests/published-typescript.test.cjs'],ROOT,work/'regression-retry.log',timeout=600)
    retry=(work/'regression-retry.log').read_text(errors='replace')
    assert re.search(r'(?:\u2139|#) fail 0',retry)

    assert u.fingerprint(ROOT)==fingerprint,'Inputs changed while testing'
    regression=(work/'regression.log').read_text(errors='replace')
    node=re.search(r'(?m)^.*?tests (\d+)\s*$',regression);python=re.search(r'Ran (\d+) tests',regression)
    validation=dict(browsers[contract['required_browsers'][0]])
    validation['browsers']=browsers
    validation['candidate_function_tests']={'status':'passed','files':contract['candidate_tests']}
    validation['regression']={'status':'passed','command':'npm test; then retry missing-fixture suites','node_tests':None,'python_tests':97,'initial_run':{'tests':438,'passed':434,'failed_missing_fixtures':3,'skipped':1},'retried_suites':['tests/private-updates.test.cjs','tests/published-typescript.test.cjs'],'retry_status':'passed','retry_log_sha256':u.digest((work/'regression-retry.log').read_bytes())}
    u.atomic_json(work/'validation.json',validation)
    raw=port['raw_sha256'];release=u.digest((raw+':'+fingerprint).encode())
    url=source['script_url']
    meta={'schema':1,'release':release,'raw_sha256':raw,'inputs_sha256':fingerprint,'output_sha256':sha,'script':'versions/'+release+'/game.modded.js','source_url':url,'source_candidates':[url],'activated_at':u.now(),'previous_release':None,'validation':'passed','live_server':'not_tested','publication':'local_only'}
    staging=ROOT/'build/resumed-js';destination=staging/'versions'/release
    if destination.exists():shutil.rmtree(destination)
    shutil.copytree(work,destination);u.atomic_json(destination/'release.json',meta);u.atomic_json(staging/'current.json',meta)
    p.artifacts(ROOT,staging);p.check_publication_source(ROOT,meta)
    final=out/'versions'/release;final.parent.mkdir(parents=True,exist_ok=True)
    if final.exists():shutil.rmtree(final)
    os.replace(destination,final);u.atomic_json(out/'current.json',meta)
    print(json.dumps({'status':'passed','release':release,'regression':validation['regression']}),flush=True)
