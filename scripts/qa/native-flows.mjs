import { readFileSync, writeFileSync, unlinkSync, readdirSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

// Explicit simulator required: never interact with another connected device.
const device = process.env.CLUBE_QA_SIMULATOR
const only = process.env.CLUBE_QA_ONLY
if (only && !['testAvatarPicker','testExternalBrowser','testAppearanceAndRotation','testLocalAccountWorkflow','testModerationAndDeletion','testRegistrationDocumentsAndRecovery'].includes(only)) throw Error('Roteiro nativo desconhecido.')
if (!/^[A-F0-9-]{36}$/i.test(device ?? '')) throw Error('Informe CLUBE_QA_SIMULATOR com o UUID do simulador isolado.')
const config = JSON.parse(readFileSync('ios/App/App/capacitor.config.json','utf8'))
const html = readFileSync('dist-mobile/index.html','utf8')
if (config.appId !== 'br.com.clubedolivro.preview' || !html.includes('/assets/')) throw Error('Gere o build mobile:local antes do teste.')
const assets = readdirSync('dist-mobile/assets').filter(name=>name.endsWith('.js')).map(name=>readFileSync('dist-mobile/assets/'+name,'utf8')).join('\n')
if (!assets.includes('demo-clube-do-livro-staging') || !assets.includes('localhost:3002')) throw Error('O teste exige o build local, sem serviços de produção.')
const q = JSON.parse(readFileSync('.local-data/qa-ios.json','utf8'))
if (!q.email?.startsWith('ios-auditoria-') || !q.email.endsWith('@example.test') || !q.password?.startsWith('TesteLocal-')) throw Error('Somente conta sintética local.')
const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const path = 'ios/App/App.xcodeproj/xcshareddata/xcschemes/NativeFlows-Local.xcscheme'
const scheme = readFileSync(path.replace('-Local',''),'utf8').replace('$(CLUBE_QA_EMAIL)',escape(q.email)).replace('$(CLUBE_QA_PASSWORD)',escape(q.password))
const configuredScheme = scheme.replace('</EnvironmentVariables>', '<EnvironmentVariable key="CLUBE_QA_BROWSER_AUTOMATION" value="'+(process.env.CLUBE_QA_BROWSER_AUTOMATION==='1'?'1':'0')+'" isEnabled="YES"/></EnvironmentVariables>')
writeFileSync(path,configuredScheme,{mode:0o600})
try {
 if(existsSync('.local-data/native-test-photo.jpg')) {
  const media=spawnSync('xcrun',['simctl','addmedia',device,'.local-data/native-test-photo.jpg'],{stdio:'inherit'})
  if(media.status!==0)throw Error('Falha ao preparar foto sintética no simulador.')
 }
 const result = spawnSync('xcodebuild',['-project','ios/App/App.xcodeproj','-scheme','NativeFlows-Local','-parallel-testing-enabled','NO','-maximum-concurrent-test-simulator-destinations','1','-destination','platform=iOS Simulator,id='+device,'-derivedDataPath','/private/tmp/clube-ios-qa','-resultBundlePath','/private/tmp/clube-native-'+Date.now()+'.xcresult','CODE_SIGNING_ALLOWED=NO',...(only?['-only-testing:NativeFlowsTests/NativeFlowsTests/'+only]:[]),'test'],{stdio:'inherit'})
 process.exitCode = result.status ?? 1
} finally { unlinkSync(path) }
