export type Target='web-desktop'|'mobile'|'tauri-avatar'
export const target=import.meta.env.VITE_TARGET as Target
export const config={
 target, showTutorialModal:target==='web-desktop',cosmic:target==='mobile',
 dpr:target==='web-desktop'?2:1.5,autoAssemblyInterval:32,
 restMode:'slow-spin' as 'slow-spin'|'still'
}
