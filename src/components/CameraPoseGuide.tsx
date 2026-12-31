import { fixedPoseNames, type FixedHandPose } from "../interaction/handPose";

const poses: { pose: FixedHandPose; instruction: string }[] = [
  {
    pose: "victory",
    instruction: "Estenda o indicador e o médio. Dobre os outros três dedos.",
  },
  {
    pose: "horns",
    instruction: "Estenda o indicador e o mindinho. Dobre o médio, o anelar e o polegar.",
  },
  {
    pose: "horns-thumb",
    instruction: "Estenda o indicador, o mindinho e o polegar. Dobre o médio e o anelar.",
  },
];

export function CameraPoseGuide() {
  return (
    <>
      <dl className="my-3 space-y-2 text-sm">
        {poses.map(({ pose, instruction }) => (
          <div key={pose}>
            <dt className="font-medium text-[#e5bf7a]">{fixedPoseNames[pose]}</dt>
            <dd className="text-stone-300">{instruction}</dd>
          </div>
        ))}
      </dl>
      <p className="mb-4 text-sm leading-relaxed text-stone-300">
        Faça as poses com a mão direita e sustente cada uma por um instante para a manopla
        acompanhar. Abra a mão para voltar à pose aberta.
      </p>
    </>
  );
}
