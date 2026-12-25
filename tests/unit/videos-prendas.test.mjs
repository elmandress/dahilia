// Los videos de las prendas (25/12/2026): archivo propio, portada elegida y
// nada de Instagram. Correr: npm run test:unit
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { videoLocal, fotoLocal } from '@/lib/media'
import { esHevc, parseReels, resolveReels } from '@/lib/reels'

const S = 'https://abcdefghij.supabase.co/storage/v1/object/public/media/reels'
const prenda = (slug, status = 'active') => ({ slug, name: slug, status, price: 1600, media: [], variants: [] })
const fila = (o = {}) => ({ video: `${S}/poncho-dahila-crochet-ab12.mp4`, poster: `${S}/poncho-dahila-crochet-cd34.jpg`, product: 'poncho', ...o })

test('el video y la portada salen del propio sitio, nunca de supabase.co', () => {
  const [r] = resolveReels(JSON.stringify([fila()]), [prenda('poncho')])
  assert.equal(r.video, '/media/reels/poncho-dahila-crochet-ab12.mp4')
  assert.equal(r.poster, '/media/reels/poncho-dahila-crochet-cd34.jpg')
})

test('los links viejos de Instagram se saltean y la sección queda escondida', () => {
  const viejos = [{ url: 'https://www.instagram.com/reel/DfnZ_qVRpWH/', product: 'poncho' }]
  assert.deepEqual(parseReels(JSON.stringify(viejos)), [])
  assert.deepEqual(resolveReels(JSON.stringify(viejos), [prenda('poncho')]), [])
})

test('sin portada, de otro sitio o de una prenda inactiva no se muestra', () => {
  for (const mal of [{ poster: undefined }, { video: 'https://otro.com/v.mp4' }, { poster: 'https://otro.com/p.jpg' }, { video: `${S}/../x.mp4` }, { product: ' ' }]) {
    assert.deepEqual(parseReels(JSON.stringify([fila(mal)])), [], JSON.stringify(mal))
  }
  assert.deepEqual(resolveReels(JSON.stringify([fila()]), [prenda('poncho', 'draft')]), [])
  assert.deepEqual(parseReels('{roto'), [])
})

test('videoLocal solo acepta mp4 propios', () => {
  assert.equal(videoLocal('/media/reels/a.mp4'), '/media/reels/a.mp4')
  for (const u of ['/media/reels/a.jpg', '/media/../a.mp4', '//otro.com/media/a.mp4', '/media/reels/a.mp4?x=1', 'javascript:1']) assert.equal(videoLocal(u), null, u)
  assert.equal(fotoLocal(`${S}/a.mp4`), `${S}/a.mp4`)
})

test('avisa si el video viene en HEVC, que muchos celulares no abren', async () => {
  assert.equal(await esHevc(new Blob(['....ftypqt  ....hvc1........hvcC....'])), true)
  assert.equal(await esHevc(new Blob(['....ftypisom....avc1........avcC....'])), false)
  const largo = new Uint8Array(6 * 1024 * 1024)
  assert.equal(await esHevc(new Blob([largo, 'hvc1....hvcC'])), true)
})

test('la web ya no incrusta Instagram', () => {
  const raiz = new URL('../../', import.meta.url)
  assert.doesNotMatch(readFileSync(new URL('src/components/ReelsSection.tsx', raiz), 'utf8'), /<iframe|\/embed/)
  assert.doesNotMatch(readFileSync(new URL('next.config.ts', raiz), 'utf8'), /frame-src https/)
})
