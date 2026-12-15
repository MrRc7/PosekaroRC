from pathlib import Path
import zipfile as z,struct
with z.ZipFile('base.apk') as src,z.ZipFile('app-unsigned.apk','w') as dst:
    def add(name,data):
        info=z.ZipInfo(name)
        pad=(-(dst.fp.tell()+30+len(name.encode())))%4
        if pad:info.extra=struct.pack('<HH',0xffff,pad)+bytes(pad)
        dst.writestr(info,data,z.ZIP_STORED)
    for f in src.namelist():add(f,src.read(f))
    add('classes.dex',Path('dex/classes.dex').read_bytes())
    for f in Path('web').glob('*'):add('assets/'+f.name,f.read_bytes())

