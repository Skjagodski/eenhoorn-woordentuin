'use strict';
const $=id=>document.getElementById(id);
const defaults=["avontuur","bibliotheek","nieuwsgierig","ontdekking","geheimzinnig","uitnodiging","verzameling","waarschijnlijk","vriendschap","zelfstandig","koninkrijk","verrassing","voorzichtig","onmiddellijk","enthousiast","herinnering","bijzonder","uiteindelijk","fotograaf","chocolade","temperatuur","wedstrijd","plattegrond","verantwoordelijk"];
const gaps=[["bibliotheek","biblio…","theek",["theek","teek","thek","tiek"]],["nieuwsgierig","nieuws…","gierig",["gierig","gierug","girig","gierich"]],["waarschijnlijk","waar…lijk","schijn",["schijn","schein","schij","schin"]],["onmiddellijk","on…lijk","middel",["middel","midel","miedel","middil"]],["enthousiast","en…siast","thou",["thou","tou","thau","tau"]],["verrassing","ver…ing","rass",["rass","ras","raas","rals"]],["herinnering","her…ering","inn",["inn","in","ien","inne"]],["uiteindelijk","uit…lijk","einde",["einde","ijnde","eind","ijnd"]],["fotograaf","foto…","graaf",["graaf","graf","graag","graav"]],["chocolade","choco…","lade",["lade","laade","ladden","ladee"]],["temperatuur","tempe…","ratuur",["ratuur","ratur","raatuur","rathuur"]],["verantwoordelijk","verant…lijk","woorde",["woorde","worde","woor","woorden"]]];
const sentences=[["Om te weten welke straat we moeten nemen, bekijken we de","plattegrond",["plattegrond","menukaart","kalender","boekenlegger"]],["In het gebouw waar je boeken kunt lenen, werkt de medewerker van de","bibliotheek",["bibliotheek","brandweer","bakkerij","bioscoop"]],["De kat liep over de smalle rand. Om niet te vallen, bewoog hij heel","voorzichtig",["voorzichtig","slordig","luidruchtig","haastig"]],["De arts meet met een thermometer mijn","temperatuur",["temperatuur","schoenmaat","leeftijd","gewicht"]],["Iedereen had het feest geheimgehouden. Voor de jarige was het een grote","verrassing",["verrassing","vergissing","voorspelling","verplichting"]],["De spelers trainden wekenlang om goed voorbereid te zijn op de","wedstrijd",["wedstrijd","vakantie","receptie","tentoonstelling"]],["Op het kaartje staat waar en wanneer het feest is. Het is een","uitnodiging",["uitnodiging","waarschuwing","handleiding","prijskaartje"]],["Hij wilde weten wat er achter de gesloten deur lag. Hij was erg","nieuwsgierig",["nieuwsgierig","tevreden","slaperig","verlegen"]],["Zij maakt voor haar werk foto’s van mensen en landschappen. Zij is","fotograaf",["fotograaf","architect","schrijver","muzikant"]],["Niemand hielp haar bij het maken van het werkstuk. Ze werkte helemaal","zelfstandig",["zelfstandig","gezamenlijk","tegelijkertijd","onderweg"]],["Een doos vol schelpen, allemaal op het strand gevonden, vormt haar","verzameling",["verzameling","vertaling","verdeling","verhuizing"]],["Toen de rookmelder afging, verlieten we het gebouw","onmiddellijk",["onmiddellijk","gisteren","regelmatig","zelden"]]];
const animals=['🐰','🐱','🐹','🐶','🦊','🐼'];
let saved={};try{saved=JSON.parse(localStorage.getItem('woordentuin-v1')||'{}')||{}}catch{}
const readingDefaults={font:'Verdana',size:100,spacing:1.7};
let reading={...readingDefaults};
try{
 const stored=JSON.parse(localStorage.getItem('woordentuin-reading-v1')||'{}')||{};
 if(['Verdana','Arial'].includes(stored.font))reading.font=stored.font;
 if([100,115,130,150].includes(stored.size))reading.size=stored.size;
 if([1.5,1.7,2,2.3].includes(stored.spacing))reading.spacing=stored.spacing;
}catch{}
function applyReading(save=false){
 const root=document.documentElement;
 root.style.setProperty('--reading-font',reading.font+',Arial,sans-serif');
 root.style.setProperty('--reading-scale',String(reading.size/100));
 root.style.setProperty('--reading-leading',String(reading.spacing));
 root.dataset.largeText=String(reading.size>=130);
 $('readingFont').value=reading.font;$('readingSize').value=String(reading.size);$('readingSpacing').value=String(reading.spacing);
 if(save){try{localStorage.setItem('woordentuin-reading-v1',JSON.stringify(reading));$('readingStatus').textContent='Opgeslagen op dit apparaat.'}catch{$('readingStatus').textContent='Je kunt deze instellingen gebruiken, maar deze browser kan ze niet bewaren.'}}
}
$('readingFont').onchange=()=>{reading.font=$('readingFont').value;applyReading(true)};
$('readingSize').onchange=()=>{reading.size=Number($('readingSize').value);applyReading(true)};
$('readingSpacing').onchange=()=>{reading.spacing=Number($('readingSpacing').value);applyReading(true)};
$('resetReading').onclick=()=>{reading={...readingDefaults};applyReading(true)};
applyReading();
let custom=Array.isArray(saved.words)?saved.words.filter(w=>typeof w==='string'&&/^[a-zà-ÿ-]{2,20}$/i.test(w)):[];
if(custom.length<4)custom=[];
let residents=saved.houseVersion===2&&Array.isArray(saved.residents)?[...new Set(saved.residents.filter(a=>animals.includes(a)))].slice(0,6):[];
const animalNames=['Konijntje','Poesje','Hamstertje','Hondje','Vosje','Pandaatje'];
let rewardPending=false;
let round=[],index=0,solved=false,paused=false,current,mode='listen';
function persist(){try{localStorage.setItem('woordentuin-v1',JSON.stringify({words:custom,residents,houseVersion:2}))}catch{$('settingsMessage').textContent='Bewaren lukt hier niet. Je kunt wel gewoon spelen.'}}
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
// Built-in exercises use ordinary audio files to avoid Firefox/macOS speech-synthesis noise.
const audioTexts=[...defaults,...sentences.map(row=>row[0])];
const recordedAudio=new Map(audioTexts.map((text,index)=>[text,`audio/${index}.mp3`]));
let activeAudio=null;
let activeUtterance=null;
function stopSpeech(){
 if(activeAudio){activeAudio.pause();activeAudio.currentTime=0;activeAudio=null;}
 if(activeUtterance&&'speechSynthesis'in window){speechSynthesis.cancel();activeUtterance=null;}
}
function speak(text){
 stopSpeech();
 const recording=recordedAudio.get(text);
 if(recording){
  const clip=new Audio(recording);activeAudio=clip;
  clip.onended=()=>{if(activeAudio===clip)activeAudio=null;};
  clip.onerror=()=>{if(activeAudio===clip){activeAudio=null;$('feedback').textContent='Het geluid kon niet worden geladen. Probeer de pagina te verversen.';}};
  clip.play().catch(()=>{if(activeAudio===clip){activeAudio=null;$('feedback').textContent='Het geluid kon niet starten. Tik nogmaals op de luidspreker.';}});
  return;
 }
 // Custom words can be spoken on other browsers; Firefox on Mac has an audio bug.
 if(/Firefox\//.test(navigator.userAgent)&&/Mac/.test(navigator.platform||navigator.userAgent)){
  $('feedback').textContent='Voor eigen woorden werkt voorlezen op de Mac in Chrome of Safari. De vaste spelwoorden werken ook hier.';return;
 }
 if(!('speechSynthesis'in window)){$('feedback').textContent='Deze browser kan eigen woorden niet voorlezen. Kies de vaste spelwoorden of speel samen.';return;}
 const u=new SpeechSynthesisUtterance(text);activeUtterance=u;u.lang='nl-NL';u.rate=.8;
 const voice=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('nl'));if(voice)u.voice=voice;
 u.onend=()=>{if(activeUtterance===u)activeUtterance=null;};
 u.onerror=()=>{if(activeUtterance===u){activeUtterance=null;$('feedback').textContent='Het voorlezen is niet gelukt. Probeer het nog eens.';}};
 speechSynthesis.speak(u);
}
function house(){$('rooms').replaceChildren(...animals.map((a,i)=>{let d=document.createElement('div');d.className='room';let s=document.createElement('span');s.textContent=residents[i]||'♡';s.className=residents[i]?'':'empty';d.append(s);return d}));$('houseNote').textContent=residents.length===6?'Wat gezellig! Alle diertjes zijn thuis.':`${residents.length} van de 6 kamers hebben een bewoner.`;$('newHouse').hidden=residents.length<6}
function chooseAnimal(){rewardPending=true;$('reward').hidden=false;$('rewardChoices').replaceChildren(...animals.filter(a=>!residents.includes(a)).map(a=>{let b=document.createElement('button');b.textContent=a+' '+animalNames[animals.indexOf(a)];b.onclick=()=>{if(!rewardPending)return;rewardPending=false;residents.push(a);persist();house();$('reward').hidden=true;$('feedback').textContent=animalNames[animals.indexOf(a)]+' woont nu in je huis!';$('prompt').textContent='Wat gezellig! Zin in nog een ronde?';$('restart').disabled=false;$('mode').disabled=false;};return b}));$('restart').disabled=true;$('mode').disabled=true;}
function finishRound(){$('pause').disabled=true;$('answers').hidden=true;$('speak').hidden=true;$('next').hidden=true;$('counter').textContent='Je ronde is klaar';$('prompt').textContent='Fijn geoefend! Kies een diertje voor je huis.';$('feedback').textContent='';if(residents.length<6)chooseAnimal();else{$('prompt').textContent='Fijn geoefend! Je dierenhuis is helemaal vol.';$('feedback').textContent='Begin een nieuw huis als je weer diertjes wilt verzamelen.'}}
function start(){if(rewardPending)return;$('reward').hidden=true;$('pause').disabled=false;stopSpeech();mode=$('mode').value;let words=custom.length?custom:defaults;round=shuffle(mode==='listen'?words:mode==='missing'?gaps:sentences).slice(0,6);index=0;paused=false;$('pause').textContent='Even pauze';render()}
function render(){stopSpeech();solved=false;$('feedback').textContent='';$('next').hidden=true;$('answers').hidden=false;$('speak').hidden=false;$('counter').textContent=`Woord ${index+1} van ${round.length}`;$('bar').style.width=`${index/round.length*100}%`;let item=round[index];if(mode==='listen'){current={answer:item,options:shuffle([item,...shuffle((custom.length?custom:defaults).filter(w=>w!==item)).slice(0,3)]),audio:item};$('prompt').textContent='Tik op de luidspreker. Welk woord hoor je?'}else if(mode==='missing'){current={answer:item[2],options:shuffle(item[3]),audio:item[0]};$('prompt').textContent=`Luister naar het woord. Welke letters ontbreken?  ${item[1]}`}else{current={answer:item[1],options:shuffle(item[2]),audio:item[0]};$('prompt').textContent=item[0]}$('answers').replaceChildren(...current.options.map(word=>{let b=document.createElement('button');b.textContent=word;b.onclick=()=>answer(word,b);return b}));house()}
function answer(word,button){if(solved||paused)return;if(word!==current.answer){$('feedback').textContent='Nog niet helemaal. Kijk rustig nog eens. Je mag opnieuw kiezen.';button.disabled=true;return}solved=true;$('feedback').textContent=mode==='missing'?`Gevonden! ${round[index][0]}.`:`Gevonden! ${current.answer}.`;$('answers').querySelectorAll('button').forEach(b=>b.disabled=true);$('next').textContent=index===round.length-1?'Ronde afronden ✨':'Volgend woord →';$('next').hidden=false;$('bar').style.width=`${(index+1)/round.length*100}%`}
window.addEventListener('pagehide',stopSpeech);
$('speak').onclick=()=>speak(current.audio);$('mode').onchange=start;$('restart').onclick=start;
$('next').onclick=()=>{index++;if(index<round.length){render();return}finishRound()};
$('pause').onclick=()=>{paused=!paused;stopSpeech();$('pause').textContent=paused?'Verder spelen':'Even pauze';$('answers').hidden=paused||index>=round.length;$('speak').hidden=paused||index>=round.length;$('next').hidden=paused||!solved||index>=round.length;$('prompt').textContent=paused?'Even niets. Je diertjes wachten op je.':mode==='listen'?'Tik op de luidspreker. Welk woord hoor je?':mode==='missing'?`Luister naar het woord. Welke letters ontbreken?  ${round[Math.min(index,round.length-1)][1]}`:round[Math.min(index,round.length-1)][0];if(!paused&&index>=round.length)$('prompt').textContent='Fijn geoefend!'};
$('save').onclick=()=>{let words=[...new Set($('custom').value.toLowerCase().split(/\n/).map(w=>w.trim()).filter(Boolean))];if(words.length<4||words.length>100||words.some(w=>! /^[a-zà-ÿ-]{2,20}$/i.test(w))){$('settingsMessage').textContent='Vul 4 tot 100 verschillende woorden in, elk met 2 tot 20 letters.';return}custom=words;persist();$('mode').value='listen';start();$('settingsMessage').textContent='Je eigen woorden staan klaar.'};
function emptyHouse(){residents=[];persist();house();if(index>=round.length&&!rewardPending){$('prompt').textContent='Een nieuw huis staat klaar. Speel een ronde voor je eerste diertje.';$('feedback').textContent=''}}
$('clear').onclick=emptyHouse;$('newHouse').onclick=emptyHouse;$('custom').value=custom.join('\n');start();
