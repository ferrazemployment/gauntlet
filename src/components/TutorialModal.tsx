import { useEffect, useRef } from "react";
import { Icon } from "./Icon";
const gestures = [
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
export function TutorialModal({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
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
      aria-labelledby="guide-title"
      className="m-auto max-h-[86dvh] w-[min(92vw,610px)] rounded-3xl border border-white/15 bg-[#191919] text-[#f6f1e7] shadow-2xl backdrop:bg-black/70"
    >
      <div className="p-6 sm:px-9">
        <div className="flex items-center justify-between">
          <h2 id="guide-title" className="text-2xl font-medium">
            Guia de movimentos
          </h2>
          <button
            className="tool"
            aria-label="Fechar guia"
            onClick={() => ref.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="my-4 text-sm leading-relaxed text-stone-300">
          Arraste em qualquer direção para explorar os 360°. Use a roda do mouse
          para aproximar. Faça os cliques seguidos na mesma região.
        </p>
        <p className="mb-4 text-sm leading-relaxed text-stone-300">
          Clique numa joia ou pressione uma tecla de 1 a 6 para ativar Poder, Espaço,
          Realidade, Alma, Mente ou Tempo, na ordem da lista.
          Segure uma joia em órbita e comece a arrastar para iluminar o encaixe.
          Solte-a sobre a luz. Para retirá-la,
          puxe-a para fora do encaixe e solte. Esc cancela o gesto e R devolve todas à órbita.
        </p>
        {import.meta.env.VITE_TRACKING !== "0" && (
          <>
            <p className="mb-4 text-sm leading-relaxed text-stone-300">
              Pressione H e ative a câmera. Com a mão direita, gire a manopla ou
              faça uma pose fixa. Estenda o indicador e o médio para Vitória.
              Para Rock, estenda o indicador e o mindinho, com o polegar recolhido
              ou aberto. Abra a mão para voltar à pose aberta.
            </p>
            <p className="mb-4 text-sm leading-relaxed text-stone-300">
              Mire a joia com a ponta do indicador esquerdo por 0,5 segundo.
              A órbita desacelera durante a mira. Para soltar, faça a mesma pausa no
              soquete iluminado ou na energia colorida da órbita. Para reiniciar a câmera,
              mire o ícone de câmera.
            </p>
          </>
        )}
        {gestures.map(([n, what, how]) => (
          <div
            key={what}
            className="grid grid-cols-[36px_1fr] gap-1 border-t border-white/10 py-2 text-sm sm:grid-cols-[40px_125px_1fr]"
          >
            <span className="text-[#f0c379]">{n}</span>
            <strong className="font-medium">{what}</strong>
            <span className="col-start-2 text-stone-400 sm:col-start-auto">
              {how}
            </span>
          </div>
        ))}
        <p className="mt-4 text-sm text-stone-300">
          Pressione S para girar sem inércia. A velocidade do giro muda os reflexos
          e as reações em quatro níveis. A montagem automática começa após 32 segundos
          sem interação.
        </p>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-stone-300">
          {[
            "S Giro",
            "F Punho",
            "E Estalo",
            "V Onda",
            "A Montagem",
            "C Ciclo",
            "R Restaurar",
          ].map((k) => (
            <span key={k}>
              <kbd className="mr-1 text-[#f0c379]">{k[0]}</kbd>
              {k.slice(2)}
            </span>
          ))}
        </div>
      </div>
    </dialog>
  );
}
