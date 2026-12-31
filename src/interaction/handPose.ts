export type FixedHandPose='victory'|'horns'|'horns-thumb'
export type HandPose='open'|'fist'|FixedHandPose

export const fixedPoseNames:Record<FixedHandPose,string>={
 victory:'Vitória',
 horns:'Rock com polegar dobrado',
 'horns-thumb':'Rock com polegar aberto'
}
