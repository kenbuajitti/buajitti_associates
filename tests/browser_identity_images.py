from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import json, base64, os
p=Path(__file__).resolve().parents[1]
state=json.loads((p/'fixtures/demo.json').read_text())
revision=0
def handle(route):
 global state,revision
 path=route.request.url.split('vault.test',1)[-1]
 if path=='/api/vault':
  if route.request.method=='PUT':
   d=route.request.post_data_json
   assert d['revision']==revision
   state=d['state'];revision+=1
  route.fulfill(status=200,json={'state':state,'revision':revision})
 elif path in ['/','/vault.html','/app.js','/style.css']:
  f=p/'public'/('vault.html' if path=='/' else path[1:])
  route.fulfill(status=200,body=f.read_bytes(),content_type={'html':'text/html','js':'text/javascript','css':'text/css'}[f.suffix[1:]])
 else: route.fulfill(status=404,body='not found')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000})
 errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
 page.route('http://vault.test/**',handle)
 page.goto('http://vault.test/')
 expect(page.locator('#shell')).to_be_visible()
 page.get_by_role('button',name='Personal & Identity').first.click()
 expect(page.get_by_role('button',name='Sample green card',exact=True)).to_be_visible()
 page.get_by_role('button',name='Driver’s license',exact=True).click()
 expect(page.get_by_text('No image added')).to_have_count(2)
 page.get_by_role('button',name='Edit record').click()
 def image(side,color):
  data=page.evaluate("""([side,color])=>{let c=document.createElement('canvas');c.width=1000;c.height=630;let x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,1000,630);x.font='bold 60px sans-serif';x.fillStyle='#fff';x.fillText('SAMPLE '+side.toUpperCase(),70,300);return c.toDataURL('image/png')}""",[side,color])
  return {'name':side+'.png','mimeType':'image/png','buffer':base64.b64decode(data.split(',')[1])}
 for side,color in [('front','#234d5b'),('back','#765d34')]:
  page.locator('#image-'+side).set_input_files(image(side,color))
  expect(page.locator('#preview-'+side+' img')).to_be_visible()
 expect(page.get_by_role('button',name='Save record')).to_be_enabled()
 page.get_by_role('button',name='Save record').click()
 expect(page.locator('#overlay')).to_be_hidden()
 r=lambda:next(r for r in state['records'] if r['id']=='r2')
 assert set(r()['identityImages'])=={'front','back'}
 assert r()['identityImages']['front']!=r()['identityImages']['back']
 back=r()['identityImages']['back']
 page.reload()
 page.get_by_role('button',name='Personal & Identity').first.click()
 page.get_by_role('button',name='Driver’s license',exact=True).click()
 expect(page.locator('#dialog img')).to_have_count(2)
 page.get_by_role('button',name='Enlarge preview').first.click()
 expect(page.get_by_role('button',name='Reduce preview')).to_be_visible()
 page.get_by_role('button',name='Edit record').click()
 page.locator('#remove-front').click()
 expect(page.locator('#preview-front')).to_contain_text('No image')
 page.get_by_role('button',name='Save record').click()
 expect(page.locator('#overlay')).to_be_hidden()
 assert r()['identityImages']=={'back':back}
 page.get_by_role('button',name='Driver’s license',exact=True).click()
 page.get_by_role('button',name='Edit record').click()
 page.locator('#image-front').set_input_files(image('front','#555'))
 expect(page.locator('#preview-front img')).to_be_visible()
 page.get_by_role('button',name='Cancel').click()
 assert r()['identityImages']=={'back':back}
 page.get_by_role('button',name='Sample passport',exact=True).click()
 page.get_by_role('button',name='Edit record').click()
 page.locator('#image-front').set_input_files(image('passport','#3456ac'))
 expect(page.locator('#preview-front img')).to_be_visible()
 page.get_by_role('button',name='Save record').click()
 expect(page.locator('#overlay')).to_be_hidden()
 assert set(next(r for r in state['records'] if r['id']=='r1')['identityImages'])=={'front'}
 assert not errors,errors
 print('PASS: browser image upload/preview, two independent sides, persisted reload, enlarge, remove, cancel, passport front-only, no JS errors')
 b.close()
