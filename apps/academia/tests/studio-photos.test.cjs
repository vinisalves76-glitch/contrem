const {test}=require('node:test'),assert=require('node:assert/strict'),{parseHTML}=require('linkedom'),vm=require('node:vm'),fs=require('node:fs'),{webcrypto}=require('node:crypto');
const path=require('node:path');
const src=path.join(__dirname,'../src');
const moduleData={title:'Turbocompressor',goal:'Conhecer componentes',body:'Leitura principal',question:'Qual peça?',options:['Compressor','Bomba'],correct:0,cards:[['Frente','Verso']],videoPlaybackId:'abcdefghijklmnop',videoPosition:'after-content'};
const project={title:'Curso publicado',audience:'Iniciantes',level:'Básico',hours:1,modules:[moduleData],refs:[],presentation:'cards-v1',interactive:true,quiz:true,score:80,attempts:2,reviewed:true,coverImage:'https://example.org/cover.jpg',cardImage:'https://example.org/card.jpg'};
const id='01234567-1234-1234-1234-123456789abc';
function domSetup(html){const {document,window}=parseHTML(html);Object.defineProperty(window.HTMLSelectElement.prototype,'value',{get(){return this.querySelector('option[selected]')?.value||this.querySelector('option')?.value||''},set(v){for(const o of this.querySelectorAll('option'))o.toggleAttribute('selected',o.value===String(v))},configurable:true});return {document,window};}
test('published course opens, uploads photo, saves position and republishes with review',async()=>{
 const {document}=domSetup(fs.readFileSync(path.join(src,'criador-ia/index.html'),'utf8'));let saved,published=false,uploads=0;
 const row={id,revision:3,title:project.title,project:structuredClone(project),published_course_id:'scorm-'+id,updated_at:new Date().toISOString()};
 const cloud={role:'admin',localKey:'test',rows:[row],load:async()=>structuredClone(row),list:async()=>[row],uploadImage:async()=>{uploads++;return 'https://example.org/turbo.jpg'},save:async p=>{saved=structuredClone(p);return {...row,revision:4}},publish:async()=>{assert.equal(saved.reviewed,true);published=true;return {courseId:'scorm-'+id,draftRevision:4}}};
 const context={document,fetch:async()=>({ok:true}),structuredClone,URL,URLSearchParams,TextEncoder,crypto:webcrypto,CONTREM_AUTHORING_BOOT:Promise.resolve(cloud),location:{search:'?draft='+id,origin:'https://example.org'},history:{replaceState(){}},localStorage:{setItem(){},getItem(){return null}},scrollTo(){},setTimeout(){},clearTimeout(){},console};context.window=context;context.parent=context;vm.createContext(context);
 await vm.runInContext(fs.readFileSync(path.join(src,'criador-ia/app.js'),'utf8'),context);
 assert(!document.getElementById('toast').textContent.includes('not defined'));
 document.querySelector('[data-module="0"]').onclick();
 assert(document.getElementById('editTitle'));assert(document.getElementById('lessonPhotoUpload'));
 await document.getElementById('lessonPhotoUpload').onchange({target:{files:[{name:'turbo.jpg'}],disabled:false}});
 assert.equal(uploads,1);document.querySelector('[data-photo-caption]').value='Carcaça do compressor';document.querySelector('[data-photo-position]').value='after-cards';
 await document.querySelector('[data-action="save"]').onclick();
 assert.equal(saved.modules[0].images[0].caption,'Carcaça do compressor');assert.equal(saved.modules[0].images[0].position,'after-cards');assert.equal(saved.coverImage,project.coverImage);assert.equal(saved.cardImage,project.cardImage);assert.equal(saved.modules[0].videoPlaybackId,moduleData.videoPlaybackId);
 assert(document.querySelector('.lesson-photo img'));
 await document.querySelector('[data-action="review"]').onclick();const reviewed=document.getElementById('reviewed');reviewed.checked=true;reviewed.onchange({target:reviewed});await document.getElementById('publishTraining').onclick();assert(published);
});
test('published learner player renders photos at all three positions with videos',async()=>{
 const {document}=domSetup('<div id="runtimeState"></div><div id="runtimeMessage"></div><div id="runtime"></div>');const m={...moduleData,images:['before-content','after-content','after-cards'].map((position,i)=>({url:`https://example.org/${i}.jpg`,caption:`Peça ${i}`,position}))};const content={...project,modules:[m]};
 const context={document,URLSearchParams,location:{search:'?course=scorm-'+id,origin:'https://example.org'},CONTREM_ACADEMY_CONFIG:{},supabase:{createClient:()=>({auth:{getUser:async()=>({data:{user:{id}}}),onAuthStateChange(){}},rpc:async()=>({data:{content,completed:0,preview:true,activities:{}}})})}};context.window=context;context.parent=context;vm.createContext(context);await vm.runInContext(fs.readFileSync(path.join(src,'scorm-player/runtime.js'),'utf8'),context);
 assert.equal(document.querySelectorAll('.lesson-photo').length,3);assert.equal(document.querySelectorAll('.lesson-video').length,1);assert.equal(document.querySelectorAll('[data-reveal]').length,1);assert(!document.getElementById('runtime').textContent.includes('not defined'));
 const html=document.getElementById('runtime').innerHTML;assert(html.indexOf('0.jpg')<html.indexOf('Leitura principal'));assert(html.indexOf('1.jpg')>html.indexOf('Leitura principal'));assert(html.indexOf('2.jpg')>html.indexOf('Verso'));
});

test('JSON imports embedded images through the existing photo upload path',async()=>{
 const {document}=domSetup(fs.readFileSync(path.join(src,'criador-ia/index.html'),'utf8'));let uploaded=0,saved;
 const raw={format:'contrem-course-v1',title:'WP14T QA',audience:'Técnicos',level:'Avançado',hours:1,interactive:true,quiz:true,score:80,attempts:2,coverImage:'data:image/jpeg;base64,ZmFrZWNvdmVy',cardImage:'data:image/jpeg;base64,ZmFrZWNhcmQ',modules:[{title:'Diagnóstico',goal:'Analisar',body:'Texto de apoio',question:'Qual teste?',options:['Medir','Trocar sem teste'],correct:0,cards:[['Pista','Explicação']],images:[{url:'data:image/jpeg;base64,ZmFrZWltYWdl',caption:'Sensor do motor',position:'after-content'}]}]};
 const cloud={role:'admin',localKey:'import-test',rows:[],uploadImage:async()=>('https://images.example/'+(++uploaded)+'.jpg'),list:async()=>[],save:async p=>{saved=structuredClone(p);return {id:'01234567-1234-1234-1234-123456789abc',revision:1,title:p.title,status:'draft',updated_at:new Date().toISOString()}}};
 let draftCopy='';const context={document,structuredClone,URL,URLSearchParams,TextEncoder,crypto:webcrypto,atob,Blob,File,CONTREM_AUTHORING_BOOT:Promise.resolve(cloud),location:{search:'',origin:'https://example.org'},history:{replaceState(){}},localStorage:{setItem(_key,value){draftCopy=value},getItem(){return null}},scrollTo(){},setTimeout(){},clearTimeout(){},console};context.window=context;context.parent=context;vm.createContext(context);
 await vm.runInContext(fs.readFileSync(path.join(src,'criador-ia/app.js'),'utf8'),context);
 const input=document.getElementById('importProject');await input.onchange({target:{files:[{size:100,text:async()=>JSON.stringify(raw)}]}});
 assert.equal(uploaded,3,document.getElementById('toast').textContent);assert(document.querySelector('#root').textContent.includes('Diagnóstico'));const imported=JSON.parse(draftCopy);assert.equal(imported.modules[0].images[0].url,'https://images.example/1.jpg');assert.equal(imported.coverImage,'https://images.example/2.jpg');assert.equal(imported.cardImage,'https://images.example/3.jpg');
});
