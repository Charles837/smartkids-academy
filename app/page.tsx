'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, Volume2, Star, Trophy, Gamepad2, Calculator, Shapes,
  Home, GraduationCap, BarChart3, Settings, Menu, X, ChevronRight,
  CheckCircle2, RotateCcw, Sparkles, Play, Lock, Award, Heart,
  Brain, Pencil, Headphones, Flame, Target
} from 'lucide-react';

type Section = 'home' | 'alphabet' | 'numbers' | 'spelling' | 'math' | 'games' | 'progress';
type Progress = { points: number; completed: string[]; quizzes: number; correct: number; streak: number };

const alphabet = [
  ['A','Apple','🍎'],['B','Ball','⚽'],['C','Cat','🐱'],['D','Dog','🐶'],['E','Elephant','🐘'],['F','Fish','🐟'],
  ['G','Giraffe','🦒'],['H','House','🏠'],['I','Ice cream','🍦'],['J','Juice','🧃'],['K','Kite','🪁'],['L','Lion','🦁'],
  ['M','Monkey','🐵'],['N','Nest','🪺'],['O','Orange','🍊'],['P','Penguin','🐧'],['Q','Queen','👑'],['R','Rainbow','🌈'],
  ['S','Sun','☀️'],['T','Turtle','🐢'],['U','Umbrella','☂️'],['V','Van','🚐'],['W','Whale','🐳'],['X','Xylophone','🎼'],
  ['Y','Yo-yo','🪀'],['Z','Zebra','🦓'],
];
const numberItems = Array.from({length: 20}, (_, i) => ({n:i+1, emoji:['⭐','🍎','🦋','⚽','🍌'][i%5]}));
const words = [
  {word:'APPLE', hint:'A fruit that can be red or green', emoji:'🍎', level:'Easy'},
  {word:'BOOK', hint:'You read this', emoji:'📚', level:'Easy'},
  {word:'HOUSE', hint:'A place where people live', emoji:'🏠', level:'Easy'},
  {word:'TIGER', hint:'A big cat with stripes', emoji:'🐯', level:'Medium'},
  {word:'PLANET', hint:'Earth is one', emoji:'🪐', level:'Medium'},
  {word:'RAINBOW', hint:'You may see this after rain', emoji:'🌈', level:'Hard'},
];
const lessons = [
  {id:'alphabet', title:'Alphabet Adventure', desc:'Discover letters A to Z', icon:'🔤', color:'peach', progress:0, section:'alphabet' as Section},
  {id:'numbers', title:'Number Galaxy', desc:'Count from 1 to 20 and beyond', icon:'🔢', color:'blue', progress:0, section:'numbers' as Section},
  {id:'spelling', title:'Spelling Stars', desc:'Build words letter by letter', icon:'✏️', color:'pink', progress:0, section:'spelling' as Section},
  {id:'math', title:'Math Magic', desc:'Add, subtract and solve', icon:'➕', color:'purple', progress:0, section:'math' as Section},
  {id:'games', title:'Brainy Games', desc:'Play while you learn', icon:'🧩', color:'green', progress:0, section:'games' as Section},
];

const navItems: {id:Section; label:string; icon:typeof Home}[] = [
  {id:'home',label:'Home',icon:Home},{id:'alphabet',label:'Alphabet',icon:BookOpen},
  {id:'numbers',label:'Numbers',icon:Shapes},{id:'spelling',label:'Spelling',icon:Pencil},
  {id:'math',label:'Math Zone',icon:Calculator},{id:'games',label:'Games',icon:Gamepad2},
  {id:'progress',label:'My Progress',icon:BarChart3},
];

function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.82;
  utterance.pitch = 1.12;
  window.speechSynthesis.speak(utterance);
}

const defaultProgress: Progress = {points:0,completed:[],quizzes:0,correct:0,streak:1};

export default function HomePage() {
  const [section,setSection] = useState<Section>('home');
  const [mobileOpen,setMobileOpen] = useState(false);
  const [selectedLetter,setSelectedLetter] = useState(0);
  const [selectedNumber,setSelectedNumber] = useState(0);
  const [wordIndex,setWordIndex] = useState(0);
  const [spellingAnswer,setSpellingAnswer] = useState('');
  const [mathAnswer,setMathAnswer] = useState('');
  const [mathQuestion,setMathQuestion] = useState({a:3,b:2,op:'+'});
  const [feedback,setFeedback] = useState('');
  const [gameIndex,setGameIndex] = useState(0);
  const [progress,setProgress] = useState<Progress>(defaultProgress);
  const [cloudReady,setCloudReady] = useState(false);
  const [childName,setChildName] = useState('Little Learner');
  const [nameEditing,setNameEditing] = useState(false);

  useEffect(() => {
    fetch('/api/progress').then(r=>r.ok?r.json():null).then(data=>{const cloud=data?.progress;if(cloud)setProgress(p=>({...p,points:Math.max(p.points,cloud.points||0),quizzes:Math.max(p.quizzes,cloud.quizzes||0),correct:Math.max(p.correct,cloud.correct||0),streak:Math.max(p.streak,cloud.streak||0),completed:[...new Set([...p.completed,...(cloud.completed_activities||[])])]}));}).catch(()=>{}).finally(()=>setCloudReady(true));
    try {
      const saved = localStorage.getItem('smartkids-progress');
      if (saved) setProgress({...defaultProgress,...JSON.parse(saved)});
      const name = localStorage.getItem('smartkids-name');
      if (name) setChildName(name);
    } catch {}
  }, []);
  useEffect(() => { localStorage.setItem('smartkids-progress',JSON.stringify(progress)); if(cloudReady)fetch('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(progress)}).catch(()=>{}); },[progress,cloudReady]);
  useEffect(() => { localStorage.setItem('smartkids-name',childName); },[childName]);

  const addPoints = (amount:number, activity?:string, correct=false) => {
    setProgress(p=>({...p,points:p.points+amount,quizzes:p.quizzes+(activity?1:0),correct:p.correct+(correct?1:0),completed:activity&&!p.completed.includes(activity)?[...p.completed,activity]:p.completed}));
  };
  const go = (id:Section) => {setSection(id);setMobileOpen(false);setFeedback('');};
  const nextMath = () => {setMathQuestion({a:Math.floor(Math.random()*9)+1,b:Math.floor(Math.random()*9)+1,op:Math.random()>.5?'+':'−'});setMathAnswer('');setFeedback('');};

  const title = navItems.find(n=>n.id===section)?.label ?? 'Home';
  const currentWord = words[wordIndex];
  const mathResult = mathQuestion.op==='+'?mathQuestion.a+mathQuestion.b:mathQuestion.a-mathQuestion.b;
  const accuracy = progress.quizzes ? Math.round(progress.correct/progress.quizzes*100) : 0;

  const checkSpelling = () => {
    if (spellingAnswer.trim().toUpperCase()===currentWord.word) {
      setFeedback('Amazing! That is correct. 🌟'); addPoints(10,'spelling',true);
    } else {setFeedback('Good try! Listen and try again. 💛');addPoints(1,undefined,false);}
  };
  const checkMath = () => {
    if (Number(mathAnswer)===mathResult) {setFeedback('Fantastic maths! 🎉');addPoints(10,'math',true);}
    else {setFeedback('Not quite. You can do it! Try again.');addPoints(1);}
  };

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileOpen?'sidebar-open':''}`}>
        <div className="brand"><div className="brand-mark">🌈</div><div><strong>SmartKids</strong><span>ACADEMY</span></div><button className="close-mobile" onClick={()=>setMobileOpen(false)}><X size={20}/></button></div>
        <div className="sidebar-label">LEARNING SPACE</div>
        <nav>{navItems.map(item=>{const Icon=item.icon;return <button key={item.id} className={`nav-item ${section===item.id?'active':''}`} onClick={()=>go(item.id)}><Icon size={19}/><span>{item.label}</span>{item.id==='progress'&&<span className="nav-dot"/>}</button>;})}</nav>
        <div className="sidebar-bottom"><div className="side-promo"><div className="promo-emoji">🚀</div><strong>Keep exploring!</strong><p>Every little step makes you brighter.</p><div className="promo-stars">✦ ✦ ✦</div></div><div className="side-footer">Made for curious minds <Heart size={12} fill="currentColor"/></div></div>
      </aside>

      {mobileOpen&&<button className="mobile-backdrop" onClick={()=>setMobileOpen(false)} aria-label="Close menu"/>}
      <section className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button>
          <div className="breadcrumb"><span>Learning Space</span><ChevronRight size={15}/><strong>{title}</strong></div>
          <div className="top-actions"><div className="streak-pill"><Flame size={16} fill="#ff9f43"/> <b>{progress.streak}</b><span>day streak</span></div><div className="points-pill"><Star size={16} fill="#ffc84a" color="#e5a400"/><b>{progress.points}</b><span>points</span></div><div className="avatar">🧒</div></div>
        </header>

        {section==='home'&&<div className="content">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR LEARNING ADVENTURE STARTS HERE</div><h1>Hello, <span>{childName}!</span> <span className="wave">👋</span></h1><p className="subheading">Ready to learn something wonderful today?</p></div><div className="welcome-art"><div className="sun-shape">☀️</div><div className="rainbow-art">🌈</div><div className="cloud-art">☁️</div></div></div>
          <div className="hero-card"><div className="hero-copy"><span className="hero-tag">✨ A LITTLE LEARNING, A LOT OF FUN</span><h2>Big discoveries<br/>start with <em>little steps.</em></h2><p>Explore letters, numbers, words and exciting games made just for you.</p><button className="primary-btn" onClick={()=>go('alphabet')}>Start learning <ChevronRight size={18}/></button></div><div className="hero-character"><div className="hero-spark s1">✦</div><div className="hero-spark s2">✧</div><div className="character-face">🦊</div><div className="character-caption">Let's learn together!</div></div><div className="hero-decoration d1">✦</div><div className="hero-decoration d2">●</div></div>
          <div className="section-heading"><div><h2>Choose your adventure</h2><p>Pick a topic and let the fun begin!</p></div><span className="see-all" onClick={()=>go('games')}>Explore all <ChevronRight size={15}/></span></div>
          <div className="lesson-grid">{lessons.map((lesson,i)=><button key={lesson.id} className={`lesson-card ${lesson.color}`} onClick={()=>go(lesson.section)}><div className="lesson-top"><span className="lesson-icon">{lesson.icon}</span><span className="lesson-arrow"><ChevronRight size={17}/></span></div><h3>{lesson.title}</h3><p>{lesson.desc}</p><div className="lesson-bottom"><span>{i===0?'26 letters':i===1?'20 numbers':i===2?'6 word levels':i===3?'Fun challenges':'5 mini games'}</span><span className="tiny-progress"><i style={{width:`${Math.min(100,progress.completed.includes(lesson.id)?100:0)}%`}}/></span></div></button>)}</div>
          <div className="bottom-grid"><div className="daily-card"><div className="daily-icon">🎯</div><div className="daily-text"><span className="mini-label">TODAY'S LITTLE CHALLENGE</span><h3>Learn 3 new letters</h3><p>Listen, repeat and discover three letters today.</p><button className="text-btn" onClick={()=>go('alphabet')}>Try the challenge <ChevronRight size={15}/></button></div><div className="challenge-art">🔤</div></div><div className="progress-card"><div className="card-heading"><h3>My achievements</h3><Award size={19}/></div><div className="achievement-stats"><div><strong>{progress.points}</strong><span>Points earned</span></div><div><strong>{progress.completed.length}</strong><span>Activities done</span></div><div><strong>{accuracy}%</strong><span>Quiz accuracy</span></div></div><div className="achievement-line"><span>🌟</span><p>{progress.points>=50?'Superstar learner! Keep shining!':'Keep learning to unlock your next star badge!'}</p></div></div></div>
        </div>}

        {section==='alphabet'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">🔤 LETTER EXPLORER</div><h1>Alphabet <span>Adventure</span></h1><p>Tap a letter to hear its name and discover a new word!</p></div>
          <div className="alphabet-layout"><div className="alphabet-board"><div className="board-heading"><div><h2>Meet the letters</h2><p>There are 26 letters in the alphabet.</p></div><span className="count-badge">A — Z</span></div><div className="letter-grid">{alphabet.map(([letter],i)=><button key={letter} onClick={()=>{setSelectedLetter(i);speak(`${letter}. ${alphabet[i][1]}`);addPoints(1);}} className={`letter-tile tile-${i%6} ${selectedLetter===i?'selected':''}`}>{letter}</button>)}</div></div><div className="letter-detail"><div className="detail-label">LET'S LEARN THIS LETTER</div><div className="big-letter">{alphabet[selectedLetter][0]}</div><div className="letter-example">{alphabet[selectedLetter][2]}</div><h2>{alphabet[selectedLetter][1]}</h2><p> {alphabet[selectedLetter][0]} is for {alphabet[selectedLetter][1].toLowerCase()}.</p><button className="listen-btn" onClick={()=>speak(`${alphabet[selectedLetter][0]} is for ${alphabet[selectedLetter][1]}`)}><Volume2 size={18}/> Listen to the sound</button><div className="detail-controls"><button onClick={()=>setSelectedLetter(Math.max(0,selectedLetter-1))} disabled={selectedLetter===0}>Previous</button><button onClick={()=>setSelectedLetter(Math.min(25,selectedLetter+1))} disabled={selectedLetter===25}>Next letter <ChevronRight size={15}/></button></div></div></div>
        </div>}

        {section==='numbers'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">🔢 COUNTING CLUB</div><h1>Number <span>Galaxy</span></h1><p>Explore numbers, count objects and have fun with maths!</p></div>
          <div className="number-feature"><div><span className="mini-label">NUMBER OF THE MOMENT</span><div className="number-big">{numberItems[selectedNumber].n}</div><h2>{numberItems[selectedNumber].n} {numberItems[selectedNumber].n===1?'star':'stars'}</h2><p>Count the objects below. Can you say the number aloud?</p><button className="listen-btn" onClick={()=>speak(`${numberItems[selectedNumber].n}`)}><Volume2 size={18}/> Hear the number</button></div><div className="counting-objects">{Array.from({length:numberItems[selectedNumber].n},(_,i)=><span key={i}>{numberItems[selectedNumber].emoji}</span>)}</div></div>
          <div className="number-grid">{numberItems.map((item,i)=><button key={item.n} onClick={()=>{setSelectedNumber(i);speak(String(item.n));addPoints(1);}} className={`number-tile ${selectedNumber===i?'selected':''}`}><strong>{item.n}</strong><span>{item.emoji}</span></button>)}</div>
          <div className="tip-strip">💡 <span><b>Little tip:</b> Touch each object as you count. Counting slowly helps you get it right!</span></div>
        </div>}

        {section==='spelling'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">✏️ WORD BUILDER</div><h1>Spelling <span>Stars</span></h1><p>Look at the picture, listen to the word and spell it!</p></div>
          <div className="spelling-wrap"><div className="spelling-card"><div className="word-level">{currentWord.level} WORD</div><div className="word-picture">{currentWord.emoji}</div><h2>{currentWord.hint}</h2><button className="listen-word" onClick={()=>speak(currentWord.word.split('').join(' '))}><Volume2 size={18}/> Listen to the spelling</button><div className="spelling-input-row"><input aria-label="Type your spelling answer" value={spellingAnswer} onChange={e=>setSpellingAnswer(e.target.value)} onKeyDown={e=>e.key==='Enter'&&checkSpelling()} placeholder="Type the word here..." maxLength={12}/><button className="primary-btn" onClick={checkSpelling}>Check <CheckCircle2 size={17}/></button></div>{feedback&&<div className={`feedback ${feedback.startsWith('Amazing')?'good':''}`}>{feedback}</div>}<div className="word-hint">Need help? The word has <b>{currentWord.word.length} letters.</b></div><div className="word-actions"><button onClick={()=>{setWordIndex((wordIndex+words.length-1)%words.length);setSpellingAnswer('');setFeedback('');}}>Previous word</button><button onClick={()=>{setWordIndex((wordIndex+1)%words.length);setSpellingAnswer('');setFeedback('');}}>Next word <ChevronRight size={15}/></button></div></div><div className="spelling-side"><div className="side-illustration">🦉</div><h3>You're a word wizard!</h3><p>Every word you learn makes your vocabulary stronger. Take your time and enjoy the journey.</p><div className="word-progress"><span>WORD COLLECTION</span><b>{wordIndex+1} / {words.length}</b></div><div className="progress-track"><i style={{width:`${((wordIndex+1)/words.length)*100}%`}}/></div></div></div>
        </div>}

        {section==='math'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">➕ THINKING TIME</div><h1>Math <span>Magic</span></h1><p>Use your brain power to solve these fun number puzzles!</p></div>
          <div className="math-stage"><div className="math-sticker">🧙‍♀️</div><div className="math-label">SOLVE THE PUZZLE</div><h2>What is the answer?</h2><div className="equation"><span>{mathQuestion.a}</span><b>{mathQuestion.op}</b><span>{mathQuestion.b}</span><b>=</b><span className="question-mark">?</span></div><div className="math-answer"><input aria-label="Math answer" type="number" value={mathAnswer} onChange={e=>setMathAnswer(e.target.value)} onKeyDown={e=>e.key==='Enter'&&checkMath()} placeholder="Your answer"/><button className="primary-btn" onClick={checkMath}>Check answer <CheckCircle2 size={17}/></button></div>{feedback&&<div className={`feedback ${feedback.startsWith('Fantastic')?'good':''}`}>{feedback}</div>}<button className="new-question" onClick={nextMath}><RotateCcw size={15}/> Give me another question</button></div>
          <div className="math-tips"><div>🍎 <b>Addition</b><span>Put numbers together.</span></div><div>🍊 <b>Subtraction</b><span>Take one number away.</span></div><div>⭐ <b>Keep practising</b><span>You get better every time!</span></div></div>
        </div>}

        {section==='games'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">🧩 PLAY & DISCOVER</div><h1>Brainy <span>Games</span></h1><p>Give your brain a workout with these fun mini challenges!</p></div>
          <div className="games-grid"><div className="game-card game-memory"><div className="game-art">🧠</div><span className="game-tag">MEMORY BOOSTER</span><h2>Emoji Memory</h2><p>Remember the emoji and pick the matching one.</p><button onClick={()=>{setGameIndex(0);go('games');}}>Play game <Play size={16}/></button></div><div className="game-card game-match"><div className="game-art">🔗</div><span className="game-tag">WORD FUN</span><h2>Word Explorer</h2><p>Listen to a word and discover its meaning.</p><button onClick={()=>{setWordIndex(0);go('spelling');}}>Play game <Play size={16}/></button></div><div className="game-card game-count"><div className="game-art">🎯</div><span className="game-tag">NUMBER SKILLS</span><h2>Count & Win</h2><p>Practise counting from one to twenty.</p><button onClick={()=>go('numbers')}>Play game <Play size={16}/></button></div></div>
          <div className="memory-game"><div className="memory-heading"><div><span className="mini-label">QUICK BRAIN CHALLENGE</span><h2>Which one is different?</h2><p>Choose the item that does not belong.</p></div><span className="game-badge">+5 points</span></div><div className="odd-options">{['🍎','🍐','🍊','🚗'].map((e,i)=><button key={e} onClick={()=>{if(i===3){setFeedback('Brilliant! The car is not a fruit. 🚗');addPoints(5,'odd-one-out',true);}else{setFeedback('Try again! Which one is not a fruit?');}}}>{e}</button>)}</div>{feedback&&<div className={`feedback ${feedback.startsWith('Brilliant')?'good':''}`}>{feedback}</div>}</div>
        </div>}

        {section==='progress'&&<div className="content">
          <div className="page-intro"><div className="eyebrow">🏆 YOUR LEARNING JOURNEY</div><h1>My <span>Progress</span></h1><p>Look how much you have learned. Keep up the great work!</p></div>
          <div className="stats-grid"><div className="stat-card"><span className="stat-icon yellow"><Star/></span><strong>{progress.points}</strong><span>Total points</span></div><div className="stat-card"><span className="stat-icon purple"><Trophy/></span><strong>{progress.completed.length}</strong><span>Activities completed</span></div><div className="stat-card"><span className="stat-icon green"><Target/></span><strong>{accuracy}%</strong><span>Quiz accuracy</span></div><div className="stat-card"><span className="stat-icon pink"><Flame/></span><strong>{progress.streak}</strong><span>Learning day streak</span></div></div>
          <div className="progress-panels"><div className="panel"><h2>Learning achievements</h2><p>Your completed activities</p>{['alphabet','numbers','spelling','math','odd-one-out'].map((item,i)=><div className="achievement-row" key={item}><span className="achievement-icon">{['🔤','🔢','✏️','➕','🧩'][i]}</span><div><b>{['Alphabet Adventure','Number Galaxy','Spelling Stars','Math Magic','Brain Challenge'][i]}</b><span>{progress.completed.includes(item)?'Completed':'Keep practising'}</span></div><span className={progress.completed.includes(item)?'status-done':'status-pending'}>{progress.completed.includes(item)?'✓':'—'}</span></div>)}</div><div className="panel profile-panel"><div className="profile-avatar">🧒</div><h2>{childName}</h2><p>Curious learner</p>{nameEditing?<div className="edit-name"><input value={childName} onChange={e=>setChildName(e.target.value)} maxLength={24}/><button onClick={()=>setNameEditing(false)}>Save</button></div>:<button className="edit-profile" onClick={()=>setNameEditing(true)}><Settings size={15}/> Edit learner name</button>}<div className="profile-note">🌱 Learning is a journey. Every step counts!</div><a className="edit-profile" href="/dashboard/certificate" style={{textDecoration:'none',marginTop:10}}>🏅 View learning certificate</a><button className="reset-btn" onClick={()=>{if(confirm('Reset all learning progress on this device?')){setProgress(defaultProgress);setFeedback('');}}}>Reset progress</button></div></div>
        </div>}

        <footer className="main-footer"><span>© 2026 SmartKids Academy</span><span>Learn • Play • Grow <span className="footer-heart">♥</span></span><span>Designed for little learners</span></footer>
      </section>
    </main>
  );
}
