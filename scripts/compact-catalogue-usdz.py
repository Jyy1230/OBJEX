"""Offline lossless USD crate packaging; preserves mesh/material/texture content and metre units."""
from pathlib import Path
import json, tempfile, zipfile, struct, hashlib
from pxr import Usd, UsdGeom, UsdUtils, Sdf
root=Path('public/models/catalogue/v3');report=[]
for path in sorted(root.glob('*.usdz')):
 before=path.stat().st_size
 with tempfile.TemporaryDirectory(prefix='ruang-usdz-') as folder:
  folder=Path(folder)
  with zipfile.ZipFile(path) as z:z.extractall(folder)
  layer=next(folder.glob('*.usda'));stage=Usd.Stage.Open(str(layer));assert UsdGeom.GetStageMetersPerUnit(stage)==1 and UsdGeom.GetStageUpAxis(stage)=='Y'
  box=UsdGeom.BBoxCache(Usd.TimeCode.Default(),['default','render','proxy']).ComputeWorldBound(stage.GetPseudoRoot()).ComputeAlignedRange();bounds=[list(box.GetMin()),list(box.GetMax())]
  # Export every textual layer as lossless binary crate, retaining relative dependencies.
  mapping={str(f.relative_to(folder)):str(f.relative_to(folder).with_suffix('.usdc')) for f in folder.rglob('*.usda')}
  for old,new in mapping.items():
   text=(folder/old).read_text()
   for source,target in mapping.items():
    text=text.replace('@./'+source+'@','@./'+target+'@').replace('@'+source+'@','@'+target+'@')
   layerObject=Sdf.Layer.CreateAnonymous('conversion.usda');assert layerObject.ImportFromString(text);assert layerObject.Export(str(folder/new))
  output=folder/'compact.usdz'
  names=['model.usdc']+sorted(n for n in mapping.values() if n!='model.usdc')+[str(f.relative_to(folder)) for f in folder.rglob('*') if f.is_file() and f.suffix.lower() in ('.png','.jpg','.jpeg')]
  with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_STORED) as z:
   for name in names:
    info=zipfile.ZipInfo(name);padding=(-(z.fp.tell()+30+len(name.encode())))%64
    if padding and padding<4:padding+=64
    if padding:info.extra=struct.pack('<HH',0x1986,padding-4)+bytes(padding-4)
    z.writestr(info,(folder/name).read_bytes())
  check=Usd.Stage.Open(str(output));b=UsdGeom.BBoxCache(Usd.TimeCode.Default(),['default','render','proxy']).ComputeWorldBound(check.GetPseudoRoot()).ComputeAlignedRange();assert all(abs(a-c)<1e-6 for a,c in zip(bounds[0]+bounds[1],list(b.GetMin())+list(b.GetMax())))
  with zipfile.ZipFile(output) as z:assert all(i.compress_type==zipfile.ZIP_STORED for i in z.infolist());textures=len([n for n in z.namelist()if n.lower().endswith(('.png','.jpg','.jpeg'))])
  data=output.read_bytes();path.write_bytes(data)
  report.append({'id':path.stem,'sourceBytes':before,'crateBytes':len(data),'worldBoundsMetres':bounds,'textures':textures,'metresPerUnit':1,'upAxis':'Y','physicalDeviceTested':False})
  print(path.stem,before,'->',len(data))
(root/'usdz-audit.json').write_text(json.dumps(report,indent=2)+'\n')
