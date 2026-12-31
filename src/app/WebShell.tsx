import {useEffect,useState} from 'react'
import {Icon,Mark} from '../components/Icon'
import {TutorialModal} from '../components/TutorialModal'
import {controls,send} from '../interaction/controls'
import {ManoplaScene} from '../scene/ManoplaScene'
import manifest from '../scene/manifest.json'
import {config} from './config'
function Experience({close}:{close:()=>void}){
 const [open,show]=useState(false)
 const [state,set]=useState({rest:config.restMode,auto:true,sector:'Dorso',angle:334,focus:'',assembly:'locked'})
 useEffect(()=>{
  const update=(e:Event)=>set((e as CustomEvent).detail)
  controls.addEventListener('status',update)
  return ()=>controls.removeEventListener('status',update)
 },[])
 const spin=state.rest==='slow-spin'
 return <main className="relative h-dvh w-screen text-stone-100">
  <ManoplaScene/>
  <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-5 sm:px-10 sm:py-8">
   <button onClick={close} className="pointer-events-auto flex items-center gap-3 text-sm font-semibold tracking-[.24em] sm:text-lg" aria-label="Voltar para a página inicial"><Mark/>MANOPLA <span className="text-xs font-normal tracking-normal text-stone-400">/ Voltar</span></button>
   <button className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-neutral-900/70 px-4 py-3 text-sm hover:border-[#e5bf7a]" onClick={()=>show(true)}><Icon name="guide"/>Movimentos</button>
  </header>
  <nav className="jewels absolute top-1/2 left-4 flex -translate-y-1/2 flex-col gap-2 sm:left-10" aria-label="Joias do infinito">
   <h2 className="mb-3 hidden text-[10px] font-semibold tracking-[.24em] text-[#d9bb87] sm:block">JOIAS DO INFINITO</h2>
   {manifest.stones.map(({id,name,color})=><button key={id} aria-label={name} aria-pressed={state.focus==='stone:'+id} onClick={()=>send(`stone:${id}`)}
    className="group flex w-fit items-center gap-4 rounded-full py-2 pr-2 text-sm text-stone-400 hover:text-white aria-pressed:text-white">
    <span className="gem-icon group-hover:scale-125 group-aria-pressed:scale-125" style={{color}}/><span className="hidden sm:inline">{name}</span>
   </button>)}
  </nav>
  <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center p-5 sm:px-10 sm:py-7 md:justify-between">
   <span className="hidden w-48 items-center gap-2.5 text-xs text-stone-400 md:flex"><Icon name="mouse"/>Arraste para girar</span>
   <div className="pointer-events-auto flex gap-1 rounded-full border border-white/15 bg-[#1b1b1b]/90 p-1.5 shadow-lg">
    {([['spin',spin?'pause':'play',spin?'Pausar giro':'Girar lentamente'],['assembly','assembly','Desmontar e remontar'],['auto','auto','Ciclo automático'],['reset','reset','Restaurar vista']] as const).map(([cmd,icon,label])=>
     <button key={cmd} className="tool" aria-label={label} title={label} aria-pressed={cmd==='auto'?state.auto:cmd==='assembly'?state.assembly!=='locked':undefined} onClick={()=>send(cmd)}><Icon name={icon}/></button>)}
    {import.meta.env.VITE_TRACKING!=='0'&&<button className="tool camera-reset" data-camera-reset aria-label="Reiniciar câmera" title="Reiniciar câmera" onClick={()=>controls.dispatchEvent(new Event('restart-camera'))}><Icon name="cameraReset"/></button>}
   </div>
   <div className="hidden w-48 items-center justify-end gap-3 text-xs tracking-wider text-stone-400 md:flex">{state.sector}<span className="h-3 border-l border-white/25"/><span className="font-mono text-[#e5bf7a]">{String(state.angle).padStart(3,'0')}°</span></div>
  </footer>
  {config.showTutorialModal&&open&&<TutorialModal close={()=>show(false)}/>}
 </main>
}


const steps = [
 {
  number: '01',
  title: 'Explore em 360°',
  description: 'Arraste em qualquer direção para girar a manopla e use a roda do mouse para aproximar. A velocidade do movimento transforma os reflexos e as reações.',
  footage: 'Mostre a rotação do dorso à palma, com uma pausa em três quartos para destacar os reflexos no metal.',
 },
 {
  number: '02',
  title: 'Descubra as joias',
  description: 'Clique em uma joia ou use as teclas de 1 a 6 para ativar seu poder. Arraste as joias entre a órbita e os encaixes iluminados.',
  footage: 'Mostre uma joia acendendo em órbita e sendo arrastada até o encaixe iluminado.',
 },
 {
  number: '03',
  title: 'Dê vida à manopla',
  description: 'Clique nos dedos para flexioná-los, na palma para fechar o punho e no dorso para abri-lo. Cada região tem uma resposta.',
  footage: 'Filme em três quartos para mostrar a flexão dos dedos, o punho fechado e o estalo.',
 },
 {
  number: '04',
  title: 'Monte e desmonte',
  description: 'Use o controle de montagem ou clique na base para separar e reencaixar as peças. O ciclo automático também pode ser ativado ou pausado.',
  footage: 'Enquadre a manopla inteira durante a separação e o reencaixe das placas.',
 },
]
const clicks = [['1×','Explore as regiões','Joias, dedos, palma, dorso e base respondem de formas diferentes.'],['2×','Punho','Abre ou fecha a manopla.'],['3×','Estalo','Aproxima os dedos e acende as seis joias.'],['4×','Onda','Uma sequência que muda conforme o ângulo.'],['5×+','Montagem','Separa e reencaixa as peças em etapas.']]
function MediaPlaceholder({label, description}: {label: string; description: string}) {
 return (
  <div className="landing-placeholder">
   <span className="landing-eyebrow">ESPAÇO PARA {label}</span>
   <p>{description}</p>
  </div>
 )
}

export default function WebShell(){
 const [experience,setExperience]=useState(()=>new URLSearchParams(location.search).has('tracking'))
 if(experience)return <Experience close={()=>setExperience(false)}/>
 return <main className="landing">
  <header className="landing-header"><a className="landing-brand" href="#inicio"><Mark/> MANOPLA</a><nav aria-label="Navegação principal"><a href="#sobre">A manopla</a><a href="#recursos">Recursos</a><a href="#tutorial">Como usar</a></nav><button className="landing-button landing-button-small" onClick={()=>setExperience(true)}>Abrir experiência <span>↗</span></button></header>
  <section className="landing-hero landing-wrap" id="inicio"><div className="hero-copy"><span className="landing-eyebrow"><i/> UMA EXPERIÊNCIA INTERATIVA EM 3D</span><h1>O poder está<br/><em>em suas mãos.</em></h1><p>Explore cada detalhe da manopla. Gire, descubra suas joias e dê movimento a uma armadura feita para surpreender.</p><div className="hero-actions"><button className="landing-button" onClick={()=>setExperience(true)}>Explorar a manopla <span>↗</span></button><a className="landing-text-link" href="#sobre">Conheça a experiência <span>↓</span></a></div></div><MediaPlaceholder label="IMAGEM" description="Manopla vista de três quartos, com as joias acesas e reflexos dourados nas placas."/><div className="hero-bottom"><span>UMA NOVA PERSPECTIVA</span><span>ROLE PARA EXPLORAR ↓</span><span>01 — 04</span></div></section>
  <section className="landing-section landing-wrap about-section" id="sobre"><div><span className="landing-eyebrow">01 / A MANOPLA</span><h2>Uma peça.<br/><em>Infinitas possibilidades.</em></h2></div><div className="section-copy"><p>Uma armadura articulada, feita para ser explorada de todos os ângulos. Cada placa, dedo e joia faz parte de uma experiência que responde ao seu toque.</p><a className="landing-text-link" href="#recursos">Descubra os recursos <span>↘</span></a></div></section>
  <section className="landing-wrap feature-intro"><MediaPlaceholder label="IMAGEM" description="Detalhe das placas, articulações e joias, com luz lateral para destacar o relevo do metal."/><div className="feature-note"><span className="landing-eyebrow">CRIADA PARA EXPLORAR</span><p>Detalhes que ganham vida a cada interação.</p><span>360° / MOVIMENTO / DESCOBERTA</span></div></section>
  <section className="landing-section landing-wrap" id="recursos"><div className="section-heading"><div><span className="landing-eyebrow">02 / RECURSOS</span><h2>Conheça cada<br/><em>movimento.</em></h2></div><p>Da primeira volta à última peça, há sempre algo novo para descobrir.</p></div><div className="feature-grid">{steps.map(({number, title, description, footage}) => (
   <article className="feature-card" key={number}>
    <MediaPlaceholder label="IMAGEM OU VÍDEO" description={footage}/>
    <div className="feature-card-copy">
     <span>{number} / 04</span>
     <h3>{title}</h3>
     <p>{description}</p>
    </div>
   </article>
  ))}</div></section>
  <section className="landing-section tutorial-section" id="tutorial"><div className="landing-wrap"><div className="section-heading"><div><span className="landing-eyebrow">03 / GUIA DE USO</span><h2>O controle está<br/><em>com você.</em></h2></div><p>Pequenos gestos revelam grandes movimentos. Faça os cliques seguidos na mesma região.</p></div><div className="tutorial-layout"><div className="click-list">{clicks.map(([count,title,description])=><div className="click-row" key={count}><strong>{count}</strong><div><h3>{title}</h3><p>{description}</p></div><span>↗</span></div>)}</div><MediaPlaceholder label="VÍDEO" description="Mostre onde clicar na manopla e como cliques seguidos acionam o punho, o estalo, a onda e a montagem."/></div><div className="tips-grid"><div><span className="landing-eyebrow">ATALHOS</span><h3>À distância de uma tecla.</h3><p>S: giro · F: punho · E: estalo · V: onda · A: montagem · C: ciclo · R: restaurar</p></div><div><span className="landing-eyebrow">CONTROLES POR CÂMERA</span><h3>Experimente com gestos.</h3><p>Quando disponível, pressione H na experiência para ativar a câmera e explorar movimentos e joias com as mãos.</p></div></div></div></section>
  <section className="landing-cta landing-wrap"><span className="landing-eyebrow">04 / SUA VEZ</span><h2>Pronto para sentir<br/><em>o poder?</em></h2><p>A experiência começa com um movimento.</p><button className="landing-button" onClick={()=>setExperience(true)}>Abrir experiência <span>↗</span></button></section>
  <footer className="landing-footer landing-wrap"><a className="landing-brand" href="#inicio"><Mark/> MANOPLA</a><span>UMA EXPERIÊNCIA INTERATIVA</span><a href="#inicio">Voltar ao topo ↑</a></footer>
 </main>
}
