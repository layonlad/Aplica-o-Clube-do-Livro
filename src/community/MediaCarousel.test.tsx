import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MediaCarousel } from './MediaCarousel'
import type { PostMedia } from '../../server/src/community-contracts'
vi.mock('./PrivateMedia',()=>({PrivateMedia:()=> <span>Foto</span>}))
vi.mock('./ReportAction',()=>({ReportAction:({id}:{id:string})=> <button>Denunciar {id}</button>}))
it('mantém a denúncia ligada a uma foto existente quando a moderação reduz o carrossel',()=>{
 const media:PostMedia[]=[{id:'first',kind:'image',width:100,height:100,duration:null},{id:'second',kind:'image',width:100,height:100,duration:null}]
 const {container,rerender}=render(<MediaCarousel media={media} alt="Imagem sintética"/>)
 const rail=container.querySelector('.media-carousel__rail')!
 Object.defineProperty(rail,'clientWidth',{value:100})
 Object.defineProperty(rail,'scrollLeft',{value:100})
 fireEvent.scroll(rail)
 expect(screen.getByRole('button',{name:'Denunciar second'})).toBeInTheDocument()
 rerender(<MediaCarousel media={[media[0]]} alt="Imagem sintética"/>)
 expect(screen.getByRole('button',{name:'Denunciar first'})).toBeInTheDocument()
})
