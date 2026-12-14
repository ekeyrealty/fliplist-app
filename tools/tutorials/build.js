// Turns raw/<name>.webm into ../../assets/video/<name>.mp4 (+ .jpg poster), mixing in the narration
// (voice/<name>/NN.mp3) at the moments each caption appeared. Usage: node build.js <name>
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const name=process.argv[2],raw=path.join(__dirname,'raw'),out=path.resolve(__dirname,'../../assets/video');
const trim=parseFloat(fs.readFileSync(path.join(raw,name+'.trim'),'utf8'));
const lines=JSON.parse(fs.readFileSync(path.join(raw,name+'.lines.json'),'utf8'));
const vdir=path.join(__dirname,'voice',name);let vtext=[];try{vtext=JSON.parse(fs.readFileSync(path.join(vdir,'lines.json'),'utf8'))}catch(e){}
const clips=lines.filter(l=>vtext[l.i]===l.text&&fs.existsSync(path.join(vdir,String(l.i).padStart(2,'0')+'.mp3')));
const args=['-loglevel','error','-y','-ss',String(trim),'-i',path.join(raw,name+'.webm')];
clips.forEach(l=>args.push('-i',path.join(vdir,String(l.i).padStart(2,'0')+'.mp3')));
if(clips.length){
  const f=clips.map((l,k)=>`[${k+1}:a]adelay=${Math.max(0,Math.round((l.at-trim)*1000)+150)}:all=1[a${k}]`).join(';')+';'+clips.map((l,k)=>`[a${k}]`).join('')+`amix=inputs=${clips.length}:normalize=0:dropout_transition=0,apad[aout]`;
  args.push('-filter_complex',f,'-map','0:v','-map','[aout]','-shortest','-c:a','aac','-b:a','64k','-ac','1');
}else args.push('-an');
args.push('-c:v','libx264','-preset','slow','-crf','27','-pix_fmt','yuv420p','-r','25','-movflags','+faststart','-tune','stillimage',path.join(out,name+'.mp4'));
execFileSync('ffmpeg',args,{stdio:'inherit'});
execFileSync('ffmpeg',['-loglevel','error','-y','-ss','1.2','-i',path.join(out,name+'.mp4'),'-frames:v','1','-q:v','4',path.join(out,name+'.jpg')]);
console.log(name,clips.length+'/'+lines.length,'lines narrated');
