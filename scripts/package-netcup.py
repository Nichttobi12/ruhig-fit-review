from pathlib import Path
import os, shutil, json, tarfile
root=Path(__file__).resolve().parent.parent
out=root/'.next/standalone'; app=out/'work/ruhig-fit-netcup'
base=root.parent.parent
for p in out.rglob('*'):
 if p.is_symlink():
  target=os.readlink(p)
  if target.startswith(str(base)):
   mapped=out/Path(target).relative_to(base)
   p.unlink();p.symlink_to(os.path.relpath(mapped,p.parent),target_is_directory=mapped.is_dir())
src=root/'node_modules'; dest=out/'outputs/ruhig-fit/node_modules'
for p in list(src.iterdir())+[x for scope in src.glob('@*') if scope.is_dir() for x in scope.iterdir()]:
 if not p.is_symlink():continue
 try:mapped=out/p.resolve().relative_to(base)
 except ValueError:continue
 d=dest/p.relative_to(src)
 if mapped.exists() and not d.exists() and not d.is_symlink():
  d.parent.mkdir(parents=True,exist_ok=True);d.symlink_to(os.path.relpath(mapped,d.parent))
shutil.copytree(root/'public',app/'public',dirs_exist_ok=True)
shutil.copytree(root/'.next/static',app/'.next/static',dirs_exist_ok=True)
(app/'.next/cache').mkdir(parents=True,exist_ok=True)
assets=['/_next/static/'+str(p.relative_to(app/'.next/static')) for p in (app/'.next/static').rglob('*') if p.suffix in ('.js','.css')]
(app/'public/precache.json').write_text(json.dumps({'assets':assets}))
archive=root.parent/'ruhigfit-netcup-app.tar.gz'
with tarfile.open(archive,'w:gz') as t:t.add(out,arcname='release')
print(archive)
