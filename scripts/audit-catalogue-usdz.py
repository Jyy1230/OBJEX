"""Verify auto-exported catalogue AR copies; never accept disconnected/changed geometry."""
from pathlib import Path
from zipfile import ZipFile
import json,re,hashlib,struct
root=Path(__file__).resolve().parent.parent
source=json.loads((root/'docs/model-audits/catalogue-v1.json').read_text())
report=[]
for item in source:
 p=root/'public/models/catalogue/v1'/f"{item['id']}.usdz"
 with ZipFile(p) as z:
  main=z.read('model.usda').decode();assert 'metersPerUnit = 1' in main and 'upAxis = "Y"' in main
  matrices=re.findall(r'matrix4d xformOp:transform = (.*)',main)
  for matrix in matrices:
   values=[float(n) for n in re.findall(r'-?\d+(?:\.\d+)?',matrix)]
   assert values==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],(item['id'],'non-identity USDZ transform')
  geometry=[n for n in z.namelist() if n.startswith('geometries/') and n.endswith('.usda')];assert geometry
  low=[float('inf')]*3;high=[-float('inf')]*3;count=0
  for name in geometry:
   assert name in main
   text=z.read(name).decode();match=re.search(r'point3f\[\] points\s*=\s*\[(.*?)\]',text,re.S);assert match
   for vertex in re.finditer(r'\(([^)]+)\)',match.group(1)):
    xyz=[float(x) for x in vertex.group(1).split(',')]
    for i,n in enumerate(xyz):low[i]=min(low[i],n);high[i]=max(high[i],n)
    count+=1
  dims=[high[i]-low[i] for i in range(3)];assert all(abs(a-b)<.00001 for a,b in zip(dims,item['dimensionsMetres']));assert abs(low[1])<.00001
  textures=[]
  for name in z.namelist():
   if name.startswith('textures/'):
    data=z.read(name);assert data[:8]==b'\x89PNG\r\n\x1a\n';width,height=struct.unpack('>II',data[16:24]);assert max(width,height)<=2048;assert name in main
    textures.append({'name':name,'width':width,'height':height})
  assert textures
  report.append({'id':item['id'],'sourceGLBSha256':item['sha256'],'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'dimensionsMetres':dims,'floorY':low[1],'vertices':count,'identityTransforms':True,'metresPerUnit':1,'textures':textures,'physicalDeviceVerified':False})
(root/'docs/model-audits/catalogue-usdz-v1.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps([{k:i[k] for k in ['id','bytes','dimensionsMetres','floorY','vertices']} for i in report]))
