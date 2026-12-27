import type { Layer } from '../src/save.ts'
export type Rect = [x:number,z:number,width:number,depth:number]
export type Gate = {z:number,to:Layer,arrival:number}
export type Zone = {name:string,ground:Rect[],gates:Gate[],trees:[number,number,boolean][],house?:[number,number]}
