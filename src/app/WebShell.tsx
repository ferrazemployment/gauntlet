import heroImage from '../../reports/landing/media/inteira.webp'
import palmImage from '../../reports/landing/media/palma.webp'
import rotationAnimation from '../../reports/landing/media/giro.webp'
import gemsImage from '../../reports/landing/media/joias-capa.webp'
import gemsAnimation from '../../reports/landing/media/joias.webp'
import fistImage from '../../reports/landing/media/punho-estalo-capa.webp'
import fistAnimation from '../../reports/landing/media/punho-estalo.webp'
import assemblyImage from '../../reports/landing/media/armadura-capa.webp'
import assemblyAnimation from '../../reports/landing/media/armadura.webp'
import tutorialImage from '../../reports/landing/media/sequencia.webp'
import tutorialAnimation from '../../reports/landing/media/onda.webp'
import {useEffect,useState} from 'react'
import {CameraPoseGuide} from '../components/CameraPoseGuide'
import {Icon,Mark} from '../components/Icon'
import {TutorialModal,type TutorialMode} from '../components/TutorialModal'
import {controls,send} from '../interaction/controls'
import {fixedPoseNames,fixedPoseShortcuts} from '../interaction/handPose'
import {ManoplaScene} from '../scene/ManoplaScene'
import manifest from '../scene/manifest.json'
import {config} from './config'
function Experience({close}:{close:()=>void}){
 const [guide,setGuide]=useState<TutorialMode|null>(null)
 const [state,set]=useState({rest:config.restMode,auto:true,sector:'Dorso',angle:334,focus:'',assembly:'locked'})
 useEffect(()=>{
  const update=(e:Event)=>set((e as CustomEvent).detail)
  controls.addEventListener('status',update)
  return ()=>controls.removeEventListener('status',update)
 },[])
 const spin=state.rest==='slow-spin'
 return <main className="relative h-dvh w-screen text-stone-100">
  <ManoplaScene/>
  <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 py-5 sm:px-10 sm:py-8">
   <button onClick={close} className="pointer-events-auto flex shrink-0 items-center gap-2 text-sm font-semibold tracking-[.24em] sm:gap-3 sm:text-lg" aria-label="Voltar para a página inicial">
    <Mark/><span className="max-[360px]:sr-only">MANOPLA</span>
    <span className="hidden text-xs font-normal tracking-normal text-stone-400 sm:inline">/ Voltar</span>
   </button>
   {config.showTutorialModal&&(
    <nav aria-label="Guias da experiência" className="pointer-events-auto flex flex-wrap justify-end gap-2">
     {import.meta.env.VITE_TRACKING!=='0'&&(
      <button className="guide-button" aria-haspopup="dialog" onClick={()=>setGuide('camera')}>
       <span className="hidden sm:block"><Icon name="guide"/></span>Gestos
      </button>
     )}
     <button className="guide-button" aria-haspopup="dialog" onClick={()=>setGuide('keyboard-mouse')}>
      <span className="hidden sm:block"><Icon name="mouse"/></span>Teclado e mouse
     </button>
    </nav>
   )}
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
  {config.showTutorialModal&&guide&&<TutorialModal mode={guide} close={()=>setGuide(null)}/>}
 </main>
}


const steps = [
 {
  number: '01',
  title: 'Explore em 360°',
  description: 'Arraste em qualquer direção para girar a manopla e use a roda do mouse para aproximar. A velocidade do movimento transforma os reflexos e as reações.',
  image: heroImage, animation: rotationAnimation, alt: 'Manopla inteira vista pelo dorso.',
 },
 {
  number: '02',
  title: 'Descubra as joias',
  description: 'Clique em uma joia ou use as teclas de 1 a 6 para ativar seu poder. Arraste as joias entre a órbita e os encaixes iluminados.',
  image: gemsImage, animation: gemsAnimation, alt: 'Manopla inteira com uma joia em destaque.',
 },
 {
  number: '03',
  title: 'Dê vida à manopla',
  description: 'Clique nos dedos para flexioná-los, na palma para fechar o punho e no dorso para abri-lo. Cada região tem uma resposta.',
  image: fistImage, animation: fistAnimation, alt: 'Manopla com os dedos flexionados em punho.',
 },
 {
  number: '04',
  title: 'Monte e desmonte',
  description: 'Use o controle de montagem ou clique na base para separar e reencaixar as peças. O ciclo automático também pode ser ativado ou pausado.',
  image: assemblyImage, animation: assemblyAnimation, alt: 'Placas e falanges da manopla separadas durante a desmontagem.',
 },
]
const clicks = [['1×','Explore as regiões','Joias, dedos, palma, dorso e base respondem de formas diferentes.'],['2×','Punho','Abre ou fecha a manopla.'],['3×','Estalo','Aproxima os dedos e acende as seis joias.'],['4×','Onda','Uma sequência que muda conforme o ângulo.'],['5×+','Montagem','Separa e reencaixa as peças em etapas.']]
function LandingMedia({image, alt, animation, eager = false}: {
 image: string
 alt: string
 animation?: string
 eager?: boolean
}) {
 const [playing, setPlaying] = useState(false)
 return (
  <figure className="landing-media">
   <img src={playing && animation ? animation : image} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async"/>
   {animation && (
    <button type="button" className="landing-media-control" onClick={() => setPlaying(!playing)}>
     {playing ? 'Parar demonstração' : 'Ver demonstração'}
    </button>
   )}
  </figure>
 )
}

export default function WebShell(){
 const [experience,setExperience]=useState(()=>new URLSearchParams(location.search).has('tracking'))
 if(experience)return <Experience close={()=>setExperience(false)}/>
 return <main className="landing">
  <header className="landing-header"><a className="landing-brand" href="#inicio"><Mark/> MANOPLA</a><nav aria-label="Navegação principal"><a href="#sobre">A manopla</a><a href="#recursos">Recursos</a><a href="#tutorial">Como usar</a></nav><button className="landing-button landing-button-small" onClick={()=>setExperience(true)}>Abrir experiência <span>↗</span></button></header>
  <section className="landing-hero landing-wrap" id="inicio"><div className="hero-copy"><span className="landing-eyebrow"><i/> UMA EXPERIÊNCIA INTERATIVA EM 3D</span><h1>O poder está<br/><em>em suas mãos.</em></h1><p>Explore cada detalhe da manopla. Gire, descubra suas joias e dê movimento a uma armadura feita para surpreender.</p><div className="hero-actions"><button className="landing-button" onClick={()=>setExperience(true)}>Explorar a manopla <span>↗</span></button><a className="landing-text-link" href="#sobre">Conheça a experiência <span>↓</span></a></div></div><LandingMedia image={heroImage} alt="Manopla dourada inteira, com joias luminosas em órbita." eager/><div className="hero-bottom"><span>UMA NOVA PERSPECTIVA</span><span>ROLE PARA EXPLORAR ↓</span><span>01 — 04</span></div></section>
  <section className="landing-section landing-wrap about-section" id="sobre"><div><span className="landing-eyebrow">01 / A MANOPLA</span><h2>Uma peça.<br/><em>Infinitas possibilidades.</em></h2></div><div className="section-copy"><p>Uma armadura articulada, feita para ser explorada de todos os ângulos. Cada placa, dedo e joia faz parte de uma experiência que responde ao seu toque.</p><a className="landing-text-link" href="#recursos">Descubra os recursos <span>↘</span></a></div></section>
  <section className="landing-wrap feature-intro"><LandingMedia image={palmImage} alt="Manopla inteira vista pela palma, com as falanges abertas."/><div className="feature-note"><span className="landing-eyebrow">CRIADA PARA EXPLORAR</span><p>Detalhes que ganham vida a cada interação.</p><span>360° / MOVIMENTO / DESCOBERTA</span></div></section>
  <section className="landing-section landing-wrap" id="recursos"><div className="section-heading"><div><span className="landing-eyebrow">02 / RECURSOS</span><h2>Conheça cada<br/><em>movimento.</em></h2></div><p>Da primeira volta à última peça, há sempre algo novo para descobrir.</p></div><div className="feature-grid">{steps.map(({number, title, description, image, animation, alt}) => (
   <article className="feature-card" key={number}>
    <LandingMedia image={image} alt={alt} animation={animation}/>
    <div className="feature-card-copy">
     <span>{number} / 04</span>
     <h3>{title}</h3>
     <p>{description}</p>
    </div>
   </article>
  ))}</div></section>
  <section className="landing-section tutorial-section" id="tutorial"><div className="landing-wrap"><div className="section-heading"><div><span className="landing-eyebrow">03 / GUIA DE USO</span><h2>O controle está<br/><em>com você.</em></h2></div><p>Pequenos gestos revelam grandes movimentos. Faça os cliques seguidos na mesma região.</p></div><div className="tutorial-layout"><div className="click-list">{clicks.map(([count,title,description])=><div className="click-row" key={count}><strong>{count}</strong><div><h3>{title}</h3><p>{description}</p></div><span>↗</span></div>)}</div><LandingMedia image={tutorialImage} alt="Sequências de poses para estalo, desmontagem e onda." animation={tutorialAnimation}/></div><div className="tips-grid">
    <div>
     <h3>Atalhos</h3>
     <p>S: giro · F: punho · E: estalo · V: onda · A: montagem · C: ciclo · R: restaurar</p>
     <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-stone-300">
      {fixedPoseShortcuts.map(([key,pose])=>(
       <li key={pose}><kbd className="mr-1 text-[#e5bf7a]">{key}</kbd>{fixedPoseNames[pose]}</li>
      ))}
     </ul>
    </div>
    {import.meta.env.VITE_TRACKING !== '0' && (
     <div>
      <h3>Gestos com a câmera</h3>
      <p>Na experiência, pressione H e selecione Ativar câmera.</p>
      <CameraPoseGuide/>
     </div>
    )}
   </div></div></section>
  <section className="landing-cta landing-wrap"><span className="landing-eyebrow">04 / SUA VEZ</span><h2>Pronto para sentir<br/><em>o poder?</em></h2><p>A experiência começa com um movimento.</p><button className="landing-button" onClick={()=>setExperience(true)}>Abrir experiência <span>↗</span></button></section>
  <footer className="landing-footer landing-wrap"><a className="landing-brand" href="#inicio"><Mark/> MANOPLA</a><span>UMA EXPERIÊNCIA INTERATIVA</span><a href="#inicio">Voltar ao topo ↑</a></footer>
 </main>
}
