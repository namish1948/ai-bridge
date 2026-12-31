const fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
assert.equal(fs.readFileSync('AI-Bridge.html','utf8'),html,'Keep the downloadable standalone build identical to the Pages build.')
const src=html.split('<script>')[1].split('</script>')[0]
new Function(src)
const {parse,prepare,transcript,unzip,markdown}=new Function(src.split('// UI')[0]+';return {parse,prepare,transcript,unzip,markdown}')()
const m=(parent,text)=>({parent,message:{author:{role:'user'},content:{parts:[text]}}})
const [c]=parse([{title:'A+B',current_node:'b',mapping:{a:m(null,'hi'),b:m('a','yes'),x:m('a','ignore')}}])
assert.deepEqual(c.messages.map(x=>x.text),['hi','yes'])
assert.equal(prepare(c,1,true,'A+B').record.title,'[hidden]')
assert.equal(prepare(c,1,true,'').record.messages.length,1)
assert.equal(parse([{chat_messages:[{sender:'human',text:'ok'}]}])[0].messages[0].role,'You')
assert.equal(parse({contents:[{role:'model',parts:[{text:'hello'}]}]})[0].messages[0].text,'hello')
assert.equal(parse([{header:'Gemini Apps',title:'Prompted demo'}])[0].source,'Gemini prompts only')
const [t]=transcript('You: mail a@example.org\nAssistant: +91 98765 43210\nUser: sk-123456789012345','Test')
const {record,hits}=prepare(t,0,true,'')
assert.equal(hits,3)
assert.deepEqual(parse(record)[0].messages,record.messages)
assert(!markdown(record).includes('example.org'))
assert.throws(()=>parse({}))
if(process.argv[2])unzip(new Uint8Array(fs.readFileSync(process.argv[2])).buffer).then(rows=>assert.equal(rows[0].messages[0].text,'demo'))

for(const prefix of ['gho_', 'ghu_', 'ghs_', 'ghr_', 'ghp_']) assert.equal(prepare({title:prefix+'x'.repeat(30),messages:[]},1,true,'').record.title,'[hidden]')

assert.equal(parse([null,{role:'user',content:'hello'}])[0].messages[0].text,'hello')
const recovered=parse([{mapping:{bad:null},current_node:'bad'},{mapping:{a:m(null,'keep')},current_node:'a'}])
assert.equal(recovered.length,1)
assert.equal(recovered[0].messages[0].text,'keep')

// Create tiny, valid ZIP archives without external packages or real chat data.
const {crc32,deflateRawSync}=require('node:zlib')
function zipFixture(entries){
 const files=[],directory=[];let offset=0
 for(const [path,body,method=0] of entries){
  const name=Buffer.from(path),raw=Buffer.from(body),data=method===8?deflateRawSync(raw):raw
  const local=Buffer.alloc(30),central=Buffer.alloc(46)
  local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(method,8)
  local.writeUInt32LE(crc32(raw),14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26)
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(method,10)
  central.writeUInt32LE(crc32(raw),16);central.writeUInt32LE(data.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(name.length,28);central.writeUInt32LE(offset,42)
  files.push(local,name,data);directory.push(central,name);offset+=local.length+name.length+data.length
 }
 const dir=Buffer.concat(directory),end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10)
 end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16)
 return Uint8Array.from(Buffer.concat([...files,dir,end])).buffer
}
const fictionalConversation=(title,text)=>JSON.stringify([{title,chat_messages:[{sender:'human',text}]}])
async function testSplitArchives(){
 const warnings=[]
 const zip=zipFixture([
  ['conversations-1.json',fictionalConversation('First','First fictional message')],
  ['conversations-2.json','[]'],
  ['conversations-3.json','{broken JSON'],
  ['conversations-4.json','{"unknown":"format"}'],
  ['nested/conversations-5.json',fictionalConversation('Last','Last fictional message'),8],
  ['other.json','{unrelated']
 ])
 const rows=await unzip(zip,warnings)
 assert.deepEqual(rows.map(r=>r.title),['First','Last'])
 assert.equal(warnings.length,3)
 assert.match(warnings[0],/conversations-2\.json/)
 assert.match(warnings[1],/conversations-3\.json.*Invalid JSON/)
 assert.match(warnings[2],/conversations-4\.json/)
 assert(!warnings.some(w=>w.includes('other.json')))
 assert.deepEqual((await unzip(zip)).map(r=>r.title),['First','Last'])
 await assert.rejects(unzip(zipFixture([['conversations.json','[]']])),/No readable.*conversations/i)
 await assert.rejects(unzip(zipFixture([['unrelated.json','{}']])),/No supported/i)
 // Structural/unsupported compression failures must not be silently skipped.
 await assert.rejects(unzip(zipFixture([
  ['conversations-1.json',fictionalConversation('First','ok')],
  ['conversations-2.json','[]',99]
 ])),/Extract the ZIP/)
 console.log('ZIP recovery: 10 assertions passed')
}
testSplitArchives().catch(error=>{console.error(error);process.exitCode=1})
