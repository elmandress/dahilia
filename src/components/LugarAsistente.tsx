// El hueco del canasto de ovillos en cada pantalla. Quién lo llena está en
// AsistenteChat.tsx; con el asistente apagado no ocupa lugar (globals.css).
import { LugarAsistente as Hueco } from './ovillos/lugares'

export const LugarAsistente = ({ donde }: { donde: 'entre' | 'ficha' | 'ig' }) => <div className={`lugar-asistente lugar-asistente--${donde}`}><Hueco /></div>
