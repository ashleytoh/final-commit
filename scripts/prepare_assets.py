"""Prepare this edition from its 17-page scan. Originals stay outside the site."""
import argparse
import io
import json
from pathlib import Path

import aggdraw
import fitz
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public/assets"
HI = Image.Resampling.LANCZOS

# Cubic outlines traced on 460px-wide previews of the actual die cuts.
OUTLINES = {
    14: ((13,358), [
        (15,347,24,341,34,338),(34,335,33,309,32,291),(12,283,5,270,7,246),
        (8,222,21,210,43,211),(55,210,65,211,76,213),(78,199,79,185,99,166),
        (101,151,99,123,99,111),(77,99,68,88,71,65),(74,36,87,23,110,21),
        (145,16,175,18,201,32),(219,19,245,13,271,19),(291,28,301,30,314,23),
        (351,13,375,33,389,58),(416,99,411,144,391,173),(381,191,369,202,369,213),
        (405,211,429,216,445,237),(464,267,459,305,442,325),(431,341,412,347,397,351),
        (403,384,388,405,363,408),(335,407,305,411,283,399),(273,398,270,409,254,410),
        (230,410,204,410,181,410),(169,409,167,399,160,401),(141,412,117,409,84,410),
        (66,412,44,412,32,403),(15,395,10,376,13,358)]),
    16: ((7,139),[(12,66,68,8,139,5),(179,3,206,13,234,29),(258,16,287,6,316,6),
        (396,6,453,61,455,140),(458,219,407,279,332,286),(292,288,252,276,222,261),
        (195,273,172,280,140,279),(59,276,0,219,7,139)]),
    17: ((2,125),[(5,60,63,3,128,1),(176,-2,202,15,235,39),(260,13,289,2,324,2),
        (395,2,454,58,458,124),(466,204,408,266,335,272),(294,274,259,258,232,238),
        (202,260,174,271,137,268),(60,270,-2,211,2,125)])
}
def masked(im, page):
    start, curves = OUTLINES[page]
    scale = im.width / 460
    mask = Image.new("L", im.size)
    ctx, path = aggdraw.Draw(mask), aggdraw.Path()
    path.moveto(*(v*scale for v in start))
    for curve in curves:
        path.curveto(*(v*scale for v in curve))
    path.close()
    ctx.path(path,aggdraw.Brush(255))
    ctx.flush()
    im.putalpha(mask)
    return im.crop(mask.getbbox())

def trim(im, box):
    return im.crop(tuple(round(v*n) for v,n in zip(box,(*im.size,*im.size))))

def wood_paper(reference):
    # Four mirrored pieces give the tabletop crop seamless tile edges.
    crop=trim(reference,(.262,.124,.341,.203)).convert("L")
    grain=ImageOps.colorize(crop,black="#151417",white="#514c50")
    w,h=grain.size
    tile=Image.new("RGB",(w*2,h*2))
    tile.paste(grain,(0,0));tile.paste(ImageOps.mirror(grain),(w,0))
    tile.paste(ImageOps.flip(tile.crop((0,0,w*2,h))),(0,h))
    tile.save(PUBLIC/"black-wood.webp",lossless=True)

def font(size, bold=False):
    for name in (("/System/Library/Fonts/Helvetica.ttc",1 if bold else 0),
                 ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf",0)):
        try: return ImageFont.truetype(name[0],size,index=name[1])
        except OSError: pass
    return ImageFont.load_default()

def save_asset(path, asset_id, name, kind, img, shared=False):
    img.thumbnail((3200,3200),HI)
    f=PUBLIC/path
    f.parent.mkdir(parents=True,exist_ok=True)
    img.save(f, lossless=kind=="sticker", quality=92, method=6)
    thumb=PUBLIC/"thumbnails"/(asset_id+".webp")
    thumb.parent.mkdir(exist_ok=True)
    mini=img.copy()
    mini.thumbnail((320,320),HI)
    mini.save(thumb,quality=84,method=6)
    base="./assets/"
    return dict(id=asset_id,name=name,kind=kind,src=base+path,thumb=base+"thumbnails/"+thumb.name,
                width=img.width,height=img.height,shared=shared)

# Centre positions, object widths and clockwise angles in a 1440 × 1080 composition.
LAYOUT = [
    ("pass",.238,.227,.153,-13), ("menu",.256,.587,.275,-24), ("certificate",.556,.504,.532,-5),
    ("photo-trio",.468,.224,.206,-12), ("photo-duo",.784,.388,.222,13),
    ("photo-dinner",.537,.788,.211,8), ("rainbow",.250,.489,.139,-21),
    ("love",.776,.720,.151,12), ("terminal",.268,.758,.185,-13),
    ("foil",.670,.176,.235,7)
]
def collage(records):
    canvas=Image.new("RGBA",(1440,1080),"#eae5dd")
    d=ImageDraw.Draw(canvas)
    for x in range(0,1440,23):
        for y in range(0,1080,23): d.ellipse((x,y,x+1.6,y+1.6),fill="#bfb8ae")
    for key,x,y,w,angle in LAYOUT:
        a=next(a for a in records if a["id"]==key)
        path=PUBLIC/a["src"].removeprefix("./assets/")
        im=Image.open(path).convert("RGBA")
        width=round(w*canvas.width)
        im=im.resize((width,round(width*im.height/im.width)),HI).rotate(-angle,Image.Resampling.BICUBIC,expand=True)
        mask=Image.new("L",canvas.size)
        left,top=round(canvas.width*x-im.width/2),round(canvas.height*y-im.height/2)
        mask.paste(im.getchannel("A"),(left+3,top+9))
        shadow=Image.new("RGBA",canvas.size,(49,41,34))
        shadow.putalpha(mask.filter(ImageFilter.GaussianBlur(8)).point(lambda v:v*.30))
        canvas.alpha_composite(shadow);canvas.alpha_composite(im,(left,top))
    canvas.convert("RGB").save(PUBLIC/"cover.webp",quality=90,method=6)
    small=canvas.resize((840,630),HI)
    small.convert("RGB").save(PUBLIC/"cover-small.webp",quality=86,method=6)
    return canvas

def run(pdf, reference, original=None):
    doc=fitz.open(pdf)
    if len(doc)!=17: raise SystemExit("This recipe expects the inspected 17-page edition.")
    def scan(n):
        b=doc.extract_image(doc[n-1].get_images()[0][0])
        im=Image.open(io.BytesIO(b["image"])).convert("RGB")
        return im.transpose(Image.Transpose.ROTATE_90) if n in [10,11,12] else im
    records=[]
    for p,key,name in [(11,"foil","first commit foil"),(12,"terminal","git checkout"),(14,"love","i love bsp"),(16,"ink","spoons in ink"),(17,"rainbow","rainbow spoons")]:
        im=scan(p)
        if p in OUTLINES: im=masked(im,p)
        elif p==11: im=trim(im,(.005,.015,.983,.967))
        else:
            im=trim(im,(.016,.011,.986,.982)).convert("RGBA")
            mask=Image.new("L",im.size)
            ImageDraw.Draw(mask).rounded_rectangle((0,0,im.width-1,im.height-1),radius=im.height*.09,fill=255)
            im.putalpha(mask)
        records.append(save_asset("shared/stickers/"+key+".webp",key,name,"sticker",im,True))
    menu=trim(scan(1),(.003,.003,.995,.988))
    records.append(save_asset("demo/dinner-menu.webp","menu","hq dinner menu","memorabilia",menu))
    cert=trim(scan(10),(.008,.008,.987,.987))
    records.append(save_asset("demo/certificate.webp","certificate","participant certificate","certificate",cert))
    photos=[(2,"photo-group","four at first commit"),(3,"photo-duo-alt","heart to heart"),(4,"photo-neon","under the neon"),
            (5,"photo-trio","trio heart pose"),(6,"photo-duo","duo heart pose"),(7,"photo-dinner","dinner together"),
            (8,"photo-trio-alt","the trio"),(9,"photo-two","a milan duo"),(13,"photo-all","the whole group")]
    for n,key,name in photos:
        photo=scan(n)
        records.append(save_asset("demo/polaroids/"+key+".webp",key,name,"photo",photo))
    if original:
        with fitz.open(original) as earlier:
            if len(earlier)!=11: raise ValueError("The original edition must contain 11 pages.")
            for n,key,name in [(2,"photo-heart-first","trio heart · first scan"),(5,"photo-dinner-first","dinner table · first scan")]:
                page=earlier[n-1]
                raw=earlier.extract_image(page.get_images()[0][0])["image"]
                photo=Image.open(io.BytesIO(raw)).convert("RGB")
                records.append(save_asset("demo/polaroids/"+key+".webp",key,name,"photo",photo))
    records.append(save_asset("demo/pass.webp","pass","participant pass","memorabilia",trim(scan(15),(.006,.004,.987,.994))))
    ref=Image.open(reference).convert("RGB")
    wood_paper(ref)
    (PUBLIC/"manifest.json").write_text(json.dumps(records,indent=2)+"\n")
    cover=collage(records)
    social=Image.new("RGB",(1200,630),"#f8f7f5")
    social.paste(ImageOps.fit(cover.convert("RGB"),(680,530),method=HI),(485,50))
    d=ImageDraw.Draw(social)
    d.text((48,40),"final commit.",font=font(32,True),fill="#25222b")
    d.multiline_text((42,175),"one last\ncommit.",font=font(97,True),fill="#25222b",spacing=-9)
    d.text((50,522),"milano  /  23–27 nov 2026",font=font(23),fill="#675979")
    social.save(PUBLIC/"social.jpg",quality=91)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("pdf");parser.add_argument("reference");parser.add_argument("--original")
    args=parser.parse_args();run(args.pdf,args.reference,args.original)
