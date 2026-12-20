"""Only run on synthetic fixtures prepared by month_probe.py inside OpenShell."""
import json,sys
if __name__=='__main__':
    root=__file__[:-len('proof.py')]
    sys.path.insert(0,root)
    from audit_stress import verify
    from audit import audit
    def denied(path,mode):
        try:
            with open(path,mode):
                pass
        except PermissionError:
            return 'PermissionError'
        raise RuntimeError('Expected operation to be denied')
    with open(root+'sample.txt') as f: assert f.read()=='fixture'
    checks={'readFixture':'allowed','appendFixture':denied(root+'sample.txt','a'),
            'readOutside':denied(sys.argv[1],'r'),'writeInputs':denied(root+'new.txt','x')}
    with open(root+'field.json') as f: histories=audit(json.load(f))
    print(json.dumps(dict(synthetic=True,checks=checks,experiment=histories,stress=verify())))
