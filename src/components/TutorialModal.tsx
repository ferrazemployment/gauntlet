import { useEffect, useId, useRef } from "react";
import { send } from "../interaction/controls";
import { fixedPoseNames, fixedPoseShortcuts } from "../interaction/handPose";
import { CameraPoseGuide } from "./CameraPoseGuide";
import { Icon } from "./Icon";

export type TutorialMode = "camera" | "keyboard-mouse";

const clicks = [
  ["1×", "Joia", "Ativa o poder da joia por 3,4 segundos."],
  ["1×", "Dedo", "Flexiona o dedo escolhido."],
  ["1×", "Palma ou dorso", "A palma fecha o punho. O dorso abre."],
  ["1×", "Punho ou base", "Desmonta e remonta as placas."],
  ["1×", "Área vazia", "Alterna entre giro lento e repouso."],
  ["2×", "Punho", "Abre ou fecha a manopla."],
  ["3×", "Estalo", "Aproxima os dedos e acende as seis joias."],
  ["4×", "Onda", "A sequência muda com o ângulo. Vire da palma para o dorso para inverter a onda."],
  ["5×+", "Montagem", "Separa e reencaixa as peças em etapas."],
];

const shortcuts = [
  ["S", "Giro"],
  ["F", "Punho"],
  ["E", "Estalo"],
  ["V", "Onda"],
  ["A", "Montagem"],
  ["C", "Ciclo"],
  ["R", "Restaurar"],
];

const cameraMovements = [
  ["Giro", "Vire o pulso para alternar entre palma, perfil e dorso."],
  ["Punho", "Feche a mão e mantenha a posição por um instante. Abra a mão para soltar."],
  ["Onda", "Com a mão aberta, acene para um lado, volte e mude de direção mais uma vez."],
  ["Estalo", "Encoste o polegar no dedo médio por um instante e solte o médio rapidamente em direção à palma."],
];

function CameraGuide() {
  return (
    <>
      <p>
        Feche o guia, pressione <kbd>H</kbd> e selecione <strong>Ativar câmera</strong>.
        Use a mão direita para controlar a manopla.
      </p>
      <h3 className="mt-4 font-medium text-stone-100">Movimentos</h3>
      <dl className="my-3 space-y-2">
        {cameraMovements.map(([name, instruction]) => (
          <div key={name}>
            <dt className="font-medium text-[#e5bf7a]">{name}</dt>
            <dd>{instruction}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mt-4 font-medium text-stone-100">Poses fixas</h3>
      <CameraPoseGuide />
      <h3 className="mb-2 font-medium text-stone-100">Joias com a mão esquerda</h3>
      <p>
        Mire a joia com a ponta do indicador esquerdo por 0,5 segundo.
        A órbita desacelera durante a mira. Para soltar, faça a mesma pausa no
        soquete iluminado ou na energia colorida da órbita. Para reiniciar a câmera,
        mire o ícone de câmera.
      </p>
    </>
  );
}

function KeyboardMouseGuide({ close }: { close: () => void }) {
  return (
    <>
      <p className="mb-4">
        Arraste em qualquer direção para explorar os 360°. Use a roda do mouse
        para aproximar. Faça os cliques seguidos na mesma região.
      </p>
      <h3 className="mb-2 font-medium text-stone-100">Poses fixas</h3>
      <p>
        Clique em uma pose para fazer o movimento. Com o guia fechado, use a tecla
        indicada. Repita o mesmo comando para voltar à mão aberta.
      </p>
      <ul className="my-3 flex flex-wrap gap-2">
        {fixedPoseShortcuts.map(([key, pose]) => (
          <li key={pose}>
            <button
              className="guide-button"
              onClick={() => {
                send(pose);
                close();
              }}
            >
              <kbd className="text-[#f0c379]" aria-hidden="true">{key}</kbd>
              {fixedPoseNames[pose]}
            </button>
          </li>
        ))}
      </ul>
      <p className="mb-4">
        Clique numa joia ou pressione uma tecla de 1 a 6 para ativar Poder, Espaço,
        Realidade, Alma, Mente ou Tempo, na ordem da lista.
        Segure uma joia em órbita e comece a arrastar para iluminar o encaixe.
        Solte-a sobre a luz. Para retirá-la, puxe-a para fora do encaixe e solte.
        Esc cancela o gesto e R devolve todas à órbita.
      </p>
      <h3 className="mb-2 font-medium text-stone-100">Cliques</h3>
      {clicks.map(([count, name, instruction]) => (
        <div
          key={name}
          className="grid grid-cols-[36px_1fr] gap-1 border-t border-white/10 py-2 sm:grid-cols-[40px_125px_1fr]"
        >
          <span className="text-[#f0c379]">{count}</span>
          <strong className="font-medium text-stone-100">{name}</strong>
          <span className="col-start-2 sm:col-start-auto">{instruction}</span>
        </div>
      ))}
      <h3 className="mb-2 mt-4 font-medium text-stone-100">Atalhos</h3>
      <p>
        Pressione S para girar sem inércia. A velocidade do giro muda os reflexos
        e as reações em quatro níveis. A montagem automática começa após 32 segundos
        sem interação.
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        {shortcuts.map(([key, name]) => (
          <li key={key}>
            <kbd className="mr-1 text-[#f0c379]">{key}</kbd>
            {name}
          </li>
        ))}
      </ul>
    </>
  );
}

export function TutorialModal({ mode, close }: { mode: TutorialMode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const title = mode === "camera" ? "Gestos com a câmera" : "Teclado e mouse";

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.currentTarget === e.target) ref.current?.close();
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-[86dvh] w-[min(92vw,610px)] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#191919] text-[#f6f1e7] shadow-2xl backdrop:bg-black/70 open:flex"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-6 py-3 sm:px-9">
        <h2 id={titleId} className="text-xl font-medium sm:text-2xl">{title}</h2>
        <button className="tool shrink-0" aria-label="Fechar guia" onClick={() => ref.current?.close()}>
          <Icon name="close" />
        </button>
      </header>
      <div
        role="region"
        aria-label="Instruções"
        tabIndex={0}
        className="min-h-0 overflow-y-auto overscroll-contain px-6 py-4 text-sm leading-relaxed text-stone-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#eac887] sm:px-9"
      >
        {mode === "camera" ? <CameraGuide /> : <KeyboardMouseGuide close={() => ref.current?.close()} />}
      </div>
    </dialog>
  );
}
