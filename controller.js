(()=>{'use strict';
const $=id=>document.getElementById(id);let writer=null,reader=null,device=null,server=null,characteristic=null,notifyCharacteristic=null,port=null,serialReader=null,connected=false,robotType='mbot1',robotName='My Robot',connectTransport='bluetooth',driveTimer=null,exploreTimer=null,exploreRunId=0,alarmPlaying=false,lastDistance=null,distanceVersion=0,requestPending=false,seq=0,sensorRequestId=0,rxBuffer=[];
if(window.matchMedia('(max-width: 620px) and (pointer: coarse)').matches)document.body.classList.add('phone-mode');
const log=(s)=>{$('log').textContent=(new Date().toLocaleTimeString()+'  '+s+'\n'+$('log').textContent).slice(0,1800)};
const setConnection=(kind)=>{connected=true;$('dot').classList.add('on');$('connection').textContent='Connected · '+kind;$('linkTile').textContent=kind;log('Connected via '+kind)};
const setDisconnected=()=>{connected=false;robotType='mbot1';writer=null;characteristic=null;notifyCharacteristic=null;port=null;$('dot').classList.remove('on');$('connection').textContent='Not connected';$('linkTile').textContent='None';stopDrive();stopExplore();log('Disconnected')};
// Makeblock mBot serial protocol: FF 55, payload length, index, action, device, data.
function makeblockFrame(action,deviceId,data=[],messageId=null){const id=messageId===null?(seq++&255):(messageId&255);const payload=[id,action,deviceId,...data];return new Uint8Array([0xff,0x55,payload.length,...payload]);}
const i16=v=>{const n=Math.max(-255,Math.min(255,Math.round(v)));return [n&255,(n>>8)&255]};
async function send(bytes){if(!connected)throw Error('Connect to a robot first');if(robotType!=='mbot1')throw Error('The '+(robotType==='mbot2'?'mBot 2':'mBot NEO')+' CyberPi profile is selected. CyberPi command-bridge support is required before movement commands can be sent safely.');if(writer)await writer.write(bytes);else if(characteristic){await characteristic.writeValue(bytes)}else throw Error('No writable connection')}
async function motor(left,right){try{await send(makeblockFrame(2,10,[9,...i16(left)]));await send(makeblockFrame(2,10,[10,...i16(right)]))}catch(e){log('Motor command: '+e.message)}}
function stopDrive(){if(driveTimer){clearInterval(driveTimer);driveTimer=null}if(connected)motor(0,0).catch(()=>{});$('stateTile').textContent='Idle'}
function drive(direction){if(!connected){log('Connect before driving');return}if(driveTimer)clearInterval(driveTimer);const s=Math.round(+$('speed').value*2.55);let l=0,r=0;if(direction==='forward'){l=-s;r=s}if(direction==='backward'){l=s;r=-s}if(direction==='left'){l=s;r=s}if(direction==='right'){l=-s;r=-s}motor(l,r);$('stateTile').textContent=direction;driveTimer=setInterval(()=>motor(l,r),180)}
document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}drive(b.dataset.move)});const release=e=>{e.preventDefault();stopDrive()};['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,release));b.addEventListener('contextmenu',e=>e.preventDefault())});

const setup=$('robotSetup');
function openRobotSetup(transport){connectTransport=transport;setup.hidden=false;$('confirmConnect').textContent=transport==='usb'?'Continue to USB':'Continue to Bluetooth';}
function closeRobotSetup(){setup.hidden=true;}
$('bluetooth').onclick=()=>openRobotSetup('bluetooth');
$('usb').onclick=()=>openRobotSetup('usb');
$('closeSetup').onclick=closeRobotSetup;
$('cancelSetup').onclick=closeRobotSetup;
let selectedRobot='mbot1';
const robotProfiles={
'mbot1':{name:'mBot 1',family:'mCore',note:'mBot 1 selected. Twinkle will load the mCore motor and sensor profile.'},
'mbot-neo':{name:'mBot NEO',family:'CyberPi',note:'mBot NEO selected. Uses CyberPi, mBot2 Shield, encoder motors and Ultrasonic Sensor 2.'},
'mbot2':{name:'mBot 2',family:'CyberPi',note:'mBot 2 selected. Uses CyberPi, mBot2 Shield, encoder motors and Ultrasonic Sensor 2.'}
};
document.querySelectorAll('[data-robot]').forEach(card=>card.addEventListener('click',()=>{
 selectedRobot=card.dataset.robot;
 document.querySelectorAll('[data-robot]').forEach(item=>{const active=item===card;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active));});
 $('robotProfileNote').textContent=robotProfiles[selectedRobot].note;
}));
$('confirmConnect').onclick=()=>{
 robotType=selectedRobot;robotName=$('robotName').value.trim()||robotProfiles[robotType].name;closeRobotSetup();
 log('Selected '+robotName+' · '+robotProfiles[robotType].name+' profile');
 if(connectTransport==='usb'&&robotType!=='mbot1'){
  log(robotProfiles[robotType].family+' USB control needs a CyberPi command bridge; Twinkle will not send mCore motor commands to this robot.');
  $('connection').textContent='CyberPi profile selected · bridge required';return;
 }
 if(connectTransport==='usb')connectUsb();else connectBluetooth();
};

$('stop').onclick=stopDrive
$('speed').value=100;$('speedValue').textContent='100%';$('speed').oninput=()=>$('speedValue').textContent=$('speed').value+'%';$('slow').onclick=()=>{$('speed').value=20;$('speedValue').textContent='20%'};$('normal').onclick=()=>{$('speed').value=100;$('speedValue').textContent='100%'};
async function connectBluetooth(){try{if(!navigator.bluetooth)throw Error('Web Bluetooth is unavailable. Try Chrome or Edge over HTTPS.');if(robotType!=='mbot1'){await connectCyberPiDiscovery();return;}device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:['0000ffe1-0000-1000-8000-00805f9b34fb']});device.addEventListener('gattserverdisconnected',setDisconnected);server=await device.gatt.connect();const svc=await server.getPrimaryService('0000ffe1-0000-1000-8000-00805f9b34fb');characteristic=await svc.getCharacteristic('0000ffe3-0000-1000-8000-00805f9b34fb');try{const notify=await svc.getCharacteristic('0000ffe2-0000-1000-8000-00805f9b34fb');await notify.startNotifications();notifyCharacteristic=notify;
// BLE sensor replies are handled by the request-ID matcher below; do not feed BLE packets into the USB stream parser.
}catch(e){log('Connected, but sensor notifications are unavailable: '+e.message)}setConnection('Bluetooth · '+(robotType==='ai-bot'?'AI Bot':'mBot profile'));}catch(e){log('Bluetooth: '+e.message);$('connection').textContent='Bluetooth unavailable';}}
async function connectCyberPiDiscovery(){
 try{
  device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:['device_information','battery_service']});
  device.addEventListener('gattserverdisconnected',setDisconnected);
  $('connection').textContent='Connecting to '+(device.name||'CyberPi device')+'…';
  server=await device.gatt.connect();
  const services=await server.getPrimaryServices();
  let writable=0,notifiable=0;
  for(const svc of services){
   log('CyberPi service: '+svc.uuid);
   const chars=await svc.getCharacteristics();
   for(const ch of chars){if(ch.properties.write||ch.properties.writeWithoutResponse)writable++;if(ch.properties.notify||ch.properties.indicate)notifiable++;}
  }
  setConnection('Bluetooth · '+robotProfiles[robotType].name+' / CyberPi');
  log('CyberPi discovered: '+services.length+' service(s), '+writable+' writable and '+notifiable+' notify characteristic(s).');
  log('Connected for device discovery only. A CyberPi command bridge is still needed for live drive and sensor control; no mCore commands were sent.');
  $('stateTile').textContent='CyberPi ready';
 }catch(e){log('CyberPi Bluetooth: '+e.message);$('connection').textContent='CyberPi not connected';}
}
$('imMaster').onclick=async()=>{try{
if(!navigator.bluetooth)throw Error('Web Bluetooth is unavailable. Use Chrome or Edge over HTTPS.');
log('Scanning for iM.Master / Mechanical Master. Turn the robot on and switch off its physical remote first.');
device=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:[0xffe0,0xffe1,0xffc0,0xffc1,'battery_service','device_information']});
device.addEventListener('gattserverdisconnected',setDisconnected);
$('connection').textContent='Connecting to '+(device.name||'Bluetooth device')+'…';
server=await device.gatt.connect();
robotType='im-master-unknown';
const services=await server.getPrimaryServices();
log('Bluetooth connected to '+(device.name||'unnamed device')+'. '+services.length+' accessible service(s) found.');
let writable=0,notifiable=0;
for(const svc of services){
log('Service: '+svc.uuid);
const chars=await svc.getCharacteristics();
for(const ch of chars){
const p=ch.properties;
if(p.write||p.writeWithoutResponse)writable++;
if(p.notify||p.indicate){
notifiable++;
try{await ch.startNotifications();ch.addEventListener('characteristicvaluechanged',e=>{const bytes=Array.from(new Uint8Array(e.target.value.buffer)).map(v=>v.toString(16).padStart(2,'0')).join(' ');log('BLE data from '+ch.uuid+': '+bytes)})}catch(e){log('Could not enable notifications on '+ch.uuid+': '+e.message)}
}
log('  Characteristic '+ch.uuid+' · '+(p.read?'read ':'')+(p.write?'write ':'')+(p.writeWithoutResponse?'write-no-response ':'')+(p.notify?'notify ':'')+(p.indicate?'indicate':''));
}
}
setConnection('iM.Master Bluetooth');
$('connection').textContent='Connected · '+(device.name||'iM.Master device')+' (inspection)';
$('linkTile').textContent='iM.Master';
log('Inspection complete: '+writable+' writable and '+notifiable+' notification characteristic(s). No movement commands sent.');
if(!services.length)log('No permitted GATT services were exposed. The app may use a proprietary service UUID or Bluetooth mode not accessible to this browser.');
}catch(e){log('iM.Master Bluetooth: '+e.message);$('connection').textContent='iM.Master not connected';}};
async function connectUsb(){try{if(!('serial'in navigator))throw Error('Web Serial is unavailable. Use Chrome or Edge on desktop with USB cable.');port=await navigator.serial.requestPort();await port.open({baudRate:115200});writer=port.writable.getWriter();serialReader=port.readable.getReader();setConnection('USB · mBot 1 / mCore');readSerial()}catch(e){log('USB: '+e.message)}}
async function readSerial(){try{while(port&&port.readable){const {value,done}=await serialReader.read();if(done)break;if(value)parseIncoming(value)}}catch(e){log('Serial read stopped: '+e.message)}}
function parseIncoming(bytes){
 rxBuffer.push(...bytes);
 if(rxBuffer.length>512)rxBuffer=rxBuffer.slice(-256);
 for(let i=0;i<rxBuffer.length-3;){
  if(rxBuffer[i]!==0xff||rxBuffer[i+1]!==0x55){i++;continue}
  // mCore replies: FF 55 index type data... 0D 0A (no length byte).
  const type=rxBuffer[i+3],dataStart=i+4;
  const dataBytes=type===2?4:type===3?2:type===1?1:0;
  if(!dataBytes){i++;continue}
  const total=4+dataBytes+2;
  if(i+total>rxBuffer.length)break;
  const end=i+total-2;
  if(rxBuffer[end]!==0x0d||rxBuffer[end+1]!==0x0a){i++;continue}
  let value;
  if(type===2)value=new DataView(new Uint8Array(rxBuffer.slice(dataStart,dataStart+4)).buffer).getFloat32(0,true);
  else if(type===3)value=new DataView(new Uint8Array(rxBuffer.slice(dataStart,dataStart+2)).buffer).getInt16(0,true);
  else value=rxBuffer[dataStart];
  if(Number.isFinite(value)&&value>=0&&value<=500)updateDistance(value);
  rxBuffer.splice(0,i+total);
  i=0;
 }
}
async function requestDistance(){// Match OWL's proven one-shot mCore read: request [id, GET, ultrasonic, port 3], then match FF 55 id type-2 float. The reply has no required CR/LF terminator.
 if(requestPending||!connected||robotType!=='mbot1')return;
 requestPending=true;
 try{
  if(notifyCharacteristic){
   const id=sensorRequestId++&255;
   const value=await new Promise(async resolve=>{
    let done=false;
    const finish=v=>{if(done)return;done=true;clearTimeout(timeout);notifyCharacteristic.removeEventListener('characteristicvaluechanged',handler);resolve(v)};
    const timeout=setTimeout(()=>finish(null),650);
    const handler=e=>{
     const a=new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength);
     for(let i=0;i+8<=a.length;i++){
      if(a[i]===0xff&&a[i+1]===0x55&&a[i+2]===id&&a[i+3]===2){
       const v=new DataView(a.buffer,a.byteOffset+i+4,4).getFloat32(0,true);
       finish(Number.isFinite(v)&&v>=0&&v<500?v:null);return;
      }
     }
    };
    notifyCharacteristic.addEventListener('characteristicvaluechanged',handler);
    try{await send(makeblockFrame(1,1,[3],id))}catch(e){finish(null);log('Distance request failed: '+e.message)}
   });
   if(value!==null)updateDistance(value);
  }else{
   // USB serial continues to use the stream parser.
   await send(makeblockFrame(1,1,[3]));
  }
 }finally{requestPending=false}
}
async function readFreshDistance(timeout=900){
 const before=distanceVersion;
 await requestDistance();
 const started=Date.now();
 while(Date.now()-started<timeout){
  if(distanceVersion>before&&lastDistance!==null)return lastDistance;
  await new Promise(resolve=>setTimeout(resolve,40));
 }
 return null;
}
const wait=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));
function updateDistance(cm){lastDistance=cm;distanceVersion++;$('distanceBadge').textContent=cm.toFixed(1)+' cm';$('distanceTile').textContent=cm.toFixed(1);$('sensorReading').textContent=cm.toFixed(1)+' cm';$('obstacleReading').textContent=cm<+$('threshold').value?'Close':'Clear';$('sensorState').textContent='LIVE SENSOR';const obs=$('obstacleMarker');const visible=cm<150;obs.setAttribute('opacity',visible?'1':'0');const y=260-Math.min(150,cm)/150*150;obs.setAttribute('transform','translate(0 '+(y-150)+')');$('objectState').textContent=visible?'OBJECT DETECTED AHEAD':'PATH CLEAR';$('objectState').style.color=visible?'#ff8292':'#9effe3';const alert=cm<+$('threshold').value;const visualOn=$('visualToggle').classList.contains('active');$('tracker').classList.toggle('danger',alert&&visualOn);document.querySelector('.sensors-card')?.classList.toggle('sensor-danger',alert&&visualOn);if($('visualToggle').classList.contains('active')&&alert){$('distanceBadge').style.color='#ff7183';$('distanceBadge').style.borderColor='#ff536b'}else{$('distanceBadge').style.color='';$('distanceBadge').style.borderColor=''}if(alert&&$('alarmToggle').classList.contains('active'))playAlarm();else if(!alert)silenceAlarm();$('alertReading').textContent=$('alarmToggle').classList.contains('active')?'Armed':'Off';}
function playAlarm(){if(alarmPlaying)return;alarmPlaying=true;$('alarmTile').textContent='Alert';$('alarmAudio').currentTime=0;$('alarmAudio').play().catch(e=>log('Alarm audio unavailable: '+e.message))}
function silenceAlarm(){alarmPlaying=false;$('alarmTile').textContent='Off';$('alarmAudio').pause();$('alarmAudio').currentTime=0}
$('alarmToggle').onclick=()=>{$('alarmToggle').classList.toggle('active');$('alertReading').textContent=$('alarmToggle').classList.contains('active')?'Armed':'Off';if(!$('alarmToggle').classList.contains('active'))silenceAlarm()};
$('visualToggle').onclick=()=> $('visualToggle').classList.toggle('active');
$('threshold').oninput=()=>{$('thresholdValue').textContent=$('threshold').value+' cm';if(lastDistance!==null)updateDistance(lastDistance)};
$('testAlarm').onclick=()=>{alarmPlaying=false;playAlarm()};$('silence').onclick=silenceAlarm;
$('explore').onclick=async()=>{
 if(!connected){log('Connect before starting explore mode');return}
 if(robotType!=='mbot1'){log('Explore mode currently requires the mBot 1 ultrasonic sensor profile.');$('exploreState').textContent='UNSUPPORTED ROBOT';return}
 if(exploreTimer)return;
 const run=++exploreRunId;let turnRight=false,lastSeenVersion=distanceVersion,clearCount=0;
 const active=()=>run===exploreRunId&&connected;
 const explorePower=Math.round(55*2.55);
 $('exploreState').textContent='SCANNING AHEAD';$('modePill').textContent='EXPLORE MODE';
 log('Explore started · continuous forward drive with live obstacle checks');
 exploreTimer=true;
 // Start a continuous cruise. Do not brake between ordinary sensor readings.
 await motor(-explorePower,explorePower);
 while(active()){
  const started=Date.now();
  while(active()&&distanceVersion===lastSeenVersion&&Date.now()-started<850)await wait(35);
  if(!active())break;
  if(distanceVersion===lastSeenVersion){
   await motor(0,0);$('exploreState').textContent='SENSOR LOST';$('modePill').textContent='STOPPED';
   log('Explore stopped: ultrasonic sensor stopped returning fresh readings.');exploreTimer=null;return;
  }
  lastSeenVersion=distanceVersion;
  const cm=lastDistance;
  if(cm===null||!Number.isFinite(cm))continue;
  if(cm<=40){
   clearCount=0;
   await motor(0,0);
   $('exploreState').textContent='OBSTACLE · AVOIDING';
   log('Obstacle detected at '+cm.toFixed(1)+' cm · stopping, reversing and turning');
   await motor(explorePower,-explorePower);await wait(380);
   if(!active())break;
   // Pivot on the spot. Reverse the turn direction on each avoidance.
   const pivot=turnRight?-150:150;
   await motor(pivot,pivot);await wait(620);turnRight=!turnRight;
   if(!active())break;
   await motor(-explorePower,explorePower);
   $('exploreState').textContent='MOVING FORWARD';
  }else{
   clearCount++;
   if(clearCount===1)$('exploreState').textContent='PATH CLEAR · CRUISING';
  }
 }
 await motor(0,0);exploreTimer=null;
};
$('exploreStop').onclick=stopExplore;
$('stop').onclick=()=>{stopExplore();stopDrive()};
$('setLight').onclick=async()=>{const c=$('lightColor').value;const rgb=[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];try{await send(makeblockFrame(2,8,[0,0,...rgb]));log('LED colour command sent')}catch(e){log('LED: '+e.message)}};
$('lightsOff').onclick=async()=>{try{await send(makeblockFrame(2,8,[0,0,0,0,0]));log('Lights off command sent')}catch(e){log(e.message)}};
const notes={C:262,E:330,G:392,A:440,high:880};document.querySelectorAll('[data-tone]').forEach(b=>b.onclick=async()=>{const n=b.dataset.tone;if(n==='stop'){try{await send(makeblockFrame(2,34,[0,0]))}catch(e){}return}try{const hz=notes[n];await send(makeblockFrame(2,34,[hz&255,hz>>8,0xe8,0x03]));log('Buzzer tone '+n)}catch(e){log('Buzzer: '+e.message)}});
setInterval(()=>{if(connected)requestDistance()},350);window.addEventListener('blur',()=>stopDrive());window.addEventListener('pagehide',()=>{stopDrive();silenceAlarm()});
})();
