#!/usr/bin/env python3
"""Compile an entirely self-contained Studio HTML from source templates."""
from pathlib import Path
import json, re, subprocess, tempfile, shutil
root=Path(__file__).resolve().parent
r=(root/'src/runtime.html').read_text(encoding='utf-8')
s=(root/'src/studio.template.html').read_text(encoding='utf-8')
layout=(root/'src/aed-document-layout.js').read_text(encoding='utf-8')
r=r.replace('__AED_DOCUMENT_LAYOUT_SOURCE__',layout,1)
s=s.replace('__AED_DOCUMENT_LAYOUT_SOURCE__',layout,1)
mixed=(root/'src/aed-mixed.js').read_text(encoding='utf-8')
r=r.replace('__AED_MIXED_SOURCE__',mixed,1)
s=s.replace('__AED_MIXED_SOURCE__',mixed,1)
version=json.loads((root/'package.json').read_text(encoding='utf-8'))['version']
if not re.fullmatch(r'\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?',version):
    raise ValueError('Versión de Studio inválida')
s=s.replace('__STUDIO_VERSION__',version)
demo=json.loads((root/'src/demo.json').read_text(encoding='utf-8'))
def js(v):
    return json.dumps(v,ensure_ascii=False).replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
s=s.replace('__RUNTIME_STRING__',js(r),1).replace('__DEMO_JSON__',js(demo),1)
s=s.replace('__PLANNING_SOURCE__',(root/'src/planning.js').read_text(encoding='utf-8'),1)
s=s.replace('__RECOVERY_SOURCE__',(root/'src/recovery.js').read_text(encoding='utf-8'),1)
s=s.replace('__AI_SOURCE__',(root/'src/ai.js').read_text(encoding='utf-8'),1)
s=s.replace('__CATALOGUE_SOURCE__',(root/'src/catalogue.js').read_text(encoding='utf-8'),1).replace('__CATALOGUE_JSON__',js(json.loads((root/'src/catalogue-adg.json').read_text(encoding='utf-8'))),1)
s=s.replace('__EDITORIAL_SOURCE__',(root/'src/editorial.js').read_text(encoding='utf-8'),1)
s=s.replace('__SHARING_SOURCE__',(root/'src/sharing.js').read_text(encoding='utf-8'),1)
s=s.replace('__SETTINGS_SOURCE__',(root/'src/settings.js').read_text(encoding='utf-8'),1)
s=s.replace('__AED_FORMULA_EDITOR_SOURCE__',(root/'src/aed-formula-editor.js').read_text(encoding='utf-8'),1)
s=s.replace('__AED_FORMULAS_SOURCE__',(root/'src/aed-formulas.js').read_text(encoding='utf-8'),1)
s=s.replace('__RUBRICS_SOURCE__',(root/'src/rubrics.js').read_text(encoding='utf-8'),1)
s=s.replace('__UNIT_EVALUATION_SOURCE__',(root/'src/unit-evaluation.js').read_text(encoding='utf-8'),1)
s=s.replace('__DELIVERY_SOURCE__',(root/'src/delivery.js').read_text(encoding='utf-8'),1)
s=s.replace('__EVALUATION_AUDIT_SOURCE__',(root/'src/evaluation-audit.js').read_text(encoding='utf-8'),1)
s=s.replace('__ACCOUNTING_DOCUMENTS_SOURCE__',(root/'src/accounting-documents.js').read_text(encoding='utf-8'),1)
s=s.replace('__ACCOUNTING_CYCLE_SOURCE__',(root/'src/accounting-cycle.js').read_text(encoding='utf-8'),1)
s=s.replace('__ACCOUNTING_PORTFOLIO_SOURCE__',(root/'src/accounting-portfolio.js').read_text(encoding='utf-8'),1)
s=s.replace('__GENERAL_GENERATION_SOURCE__',(root/'src/general-generation.js').read_text(encoding='utf-8'),1)
s=s.replace('__PROFESSIONAL_VISUAL_SOURCE__',(root/'src/professional-visual.js').read_text(encoding='utf-8'),1)
s=s.replace('__PROFESSIONAL_DOCUMENTS_SOURCE__',(root/'src/professional-documents.js').read_text(encoding='utf-8'),1)
s=s.replace('__ENTERPRISE_SOURCE__',(root/'src/enterprise-ledger.js').read_text(encoding='utf-8')+'\n'+(root/'src/enterprise.js').read_text(encoding='utf-8'),1)
(root/'index.html').write_text(s,encoding='utf-8')
if shutil.which('node'):
    with tempfile.TemporaryDirectory() as d:
        for name,html in [('studio',s),('runtime',r.replace('__PACKAGE_JSON__','{}').replace('__MODE_JSON__','"offline"'))]:
            target=Path(d)/f'{name}.js';target.write_text('\n'.join(re.findall(r'<script(?:\s[^>]*)?>(.*?)</script\s*>',html,re.S|re.I)),encoding='utf-8')
            subprocess.run(['node','--check',str(target)],check=True)
print('AulaFP360 Studio: index.html generado correctamente.')
