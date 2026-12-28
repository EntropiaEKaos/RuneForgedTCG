/** Original, monochrome heraldic signs for art-free card placeholders. */
const PATHS:Record<string,string[]>={
 unit:["M12 10 49 47M10 12l4 14 12-12zM39 49l10-10M47 47l7 7","M54 10 17 47M52 10 38 14l12 12zM15 39l10 10M17 47l-7 7"],
 spell:["M32 5 37 24 59 32 37 39 32 59 26 39 5 32 26 24z","M32 17v30M17 32h30"],
 enchantment:["M32 32C22 11 7 19 7 32s15 21 25 0c10-21 25-13 25 0s-15 21-25 0","M32 6v9M32 49v9"],
 artifact:["m32 6 23 13v26L32 58 9 45V19z","m9 19 23 13 23-13M32 32v26M20 13l24 13"],
 equipment:["M32 6 53 14v16c0 13-9 22-21 28C20 52 11 43 11 30V14z","M32 15v29M24 28h16M27 44h10"],
 champion:["M9 20 22 30 32 10 42 30 55 20 49 49H15z","M15 42h34M19 54h26"],
 sentinela:["M13 9v13l7 7v16l-6 8h36l-6-8V29l7-7V9h-9v10h-5V9H27v10h-5V9z","M19 43h26"],
 deity:["M32 3v12M32 49v12M3 32h12M49 32h12M11 11l9 9M44 44l9 9M11 53l9-9M44 20l9-9","M32 17 47 32 32 47 17 32z","M24 32a8 8 0 1 0 16 0 8 8 0 1 0-16 0z"],
 structure:["M8 54h48M14 54V24h12V10h12v14h12v30M27 54V40h10v14","M14 24V16M50 24V16M31 18h2M20 31h2M42 31h2"],
 ritual:["M32 8 55 25 46 52H18L9 25zM32 8 46 52 9 25h46L18 52z","M32 25 39 32 32 39 25 32z"],
 trap:["M32 6 58 32 32 58 6 32zM32 17 47 32 32 47 17 32z","M21 32h22M32 21v22","M13 13l8 8M43 43l8 8M13 51l8-8M43 21l8-8"],
};
export default function CardFaceGlyph({kind}:{kind:string}) {
 return <svg className="card-face-glyph" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">{(PATHS[kind]??PATHS.artifact).map((d,index)=><path key={index} d={d}/>)}</svg>;
}
